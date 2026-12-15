-- ============================================================================
-- Project 9: Personal Expense Tracker & Budget Dashboard (Banking & Finance)
-- File: 03_plsql_budget_breach_check.sql
-- Purpose: PL/SQL Function, Audit Procedure, and Trigger for Budget Breaches
-- ============================================================================

SET SERVEROUTPUT ON;

-- 1. PL/SQL Function: Evaluate Budget Status for a Given Month & Category
CREATE OR REPLACE FUNCTION FN_CHECK_BUDGET_STATUS (
  p_month_key     IN VARCHAR2,
  p_category_name IN VARCHAR2
) RETURN VARCHAR2 AS
  v_net_spend     NUMBER(12,2) := 0;
  v_budget_limit  NUMBER(12,2) := 0;
  v_warning_pct   NUMBER(5,2)  := 85;
  v_util_pct      NUMBER(7,2)  := 0;
BEGIN
  IF p_category_name = 'Uncategorised' THEN
    SELECT NVL(SUM(f.SIGNED_AMOUNT_INR), 0)
    INTO v_net_spend
    FROM FACT_EXPENSES f
    JOIN DIM_CATEGORY c ON f.CATEGORY_ID = c.CATEGORY_ID
    WHERE f.MONTH_KEY = p_month_key AND c.CATEGORY_NAME = 'Uncategorised';

    IF v_net_spend > 0 THEN
      RETURN 'WARNING';
    ELSE
      RETURN 'OK';
    END IF;
  END IF;

  SELECT NVL(SUM(f.SIGNED_AMOUNT_INR), 0)
  INTO v_net_spend
  FROM FACT_EXPENSES f
  JOIN DIM_CATEGORY c ON f.CATEGORY_ID = c.CATEGORY_ID
  WHERE f.MONTH_KEY = p_month_key
    AND c.CATEGORY_NAME = p_category_name;

  SELECT b.MONTHLY_LIMIT_INR, b.WARNING_THRESHOLD_PCT
  INTO v_budget_limit, v_warning_pct
  FROM FACT_MONTHLY_BUDGET b
  JOIN DIM_CATEGORY c ON b.CATEGORY_ID = c.CATEGORY_ID
  WHERE c.CATEGORY_NAME = p_category_name
    AND b.EFFECTIVE_MONTH_KEY = 'ALL';

  IF v_budget_limit <= 0 THEN
    RETURN 'OK';
  END IF;

  v_util_pct := (v_net_spend / v_budget_limit) * 100;

  IF v_net_spend > v_budget_limit THEN
    RETURN 'BREACH';
  ELSIF v_util_pct >= v_warning_pct THEN
    RETURN 'WARNING';
  ELSE
    RETURN 'OK';
  END IF;
EXCEPTION
  WHEN NO_DATA_FOUND THEN
    RETURN 'OK';
END FN_CHECK_BUDGET_STATUS;
/

-- 2. PL/SQL Procedure: Audit All Categories for a Month & Log Breaches
CREATE OR REPLACE PROCEDURE PRC_AUDIT_MONTHLY_BUDGETS (
  p_month_key IN VARCHAR2
) AS
  CURSOR c_eval IS
    SELECT
      c.CATEGORY_NAME,
      NVL(SUM(f.SIGNED_AMOUNT_INR), 0) AS NET_SPEND_INR,
      NVL(b.MONTHLY_LIMIT_INR, 0)      AS BUDGET_LIMIT_INR,
      NVL(b.WARNING_THRESHOLD_PCT, 85) AS WARNING_PCT
    FROM DIM_CATEGORY c
    LEFT JOIN FACT_EXPENSES f
      ON f.CATEGORY_ID = c.CATEGORY_ID AND f.MONTH_KEY = p_month_key
    LEFT JOIN FACT_MONTHLY_BUDGET b
      ON b.CATEGORY_ID = c.CATEGORY_ID AND b.EFFECTIVE_MONTH_KEY = 'ALL'
    GROUP BY c.CATEGORY_NAME, b.MONTHLY_LIMIT_INR, b.WARNING_THRESHOLD_PCT
    ORDER BY c.CATEGORY_NAME;

  v_status  VARCHAR2(10);
  v_util    NUMBER(7,2);
  v_msg     VARCHAR2(300);
  v_breaches NUMBER := 0;
BEGIN
  DELETE FROM LOG_BUDGET_ALERTS WHERE MONTH_KEY = p_month_key;

  DBMS_OUTPUT.PUT_LINE('=== PL/SQL BUDGET AUDIT FOR ' || p_month_key || ' ===');

  FOR r IN c_eval LOOP
    v_status := FN_CHECK_BUDGET_STATUS(p_month_key, r.CATEGORY_NAME);

    IF r.BUDGET_LIMIT_INR > 0 THEN
      v_util := ROUND((r.NET_SPEND_INR / r.BUDGET_LIMIT_INR) * 100, 2);
    ELSE
      v_util := 0;
    END IF;

    IF v_status = 'BREACH' THEN
      v_breaches := v_breaches + 1;
      v_msg := 'ORA-20001 BREACH: ' || r.CATEGORY_NAME ||
               ' net spend Rs ' || TO_CHAR(r.NET_SPEND_INR, 'FM999990.00') ||
               ' exceeds budget Rs ' || TO_CHAR(r.BUDGET_LIMIT_INR, 'FM999990.00') ||
               ' (' || TO_CHAR(v_util, 'FM990.0') || '%)';
    ELSIF v_status = 'WARNING' THEN
      v_msg := 'WARNING: ' || r.CATEGORY_NAME ||
               ' at ' || TO_CHAR(v_util, 'FM990.0') || '% of monthly limit.';
    ELSE
      v_msg := 'OK: Within monthly budget.';
    END IF;

    IF v_status IN ('BREACH', 'WARNING') THEN
      INSERT INTO LOG_BUDGET_ALERTS (
        MONTH_KEY, CATEGORY_NAME, NET_SPEND_INR, BUDGET_LIMIT_INR,
        UTILIZATION_PCT, STATUS_CODE, ALERT_MESSAGE
      ) VALUES (
        p_month_key, r.CATEGORY_NAME, r.NET_SPEND_INR, r.BUDGET_LIMIT_INR,
        v_util, v_status, v_msg
      );
      DBMS_OUTPUT.PUT_LINE('[' || v_status || '] ' || v_msg);
    END IF;
  END LOOP;

  DBMS_OUTPUT.PUT_LINE('Total breaches flagged: ' || v_breaches);
  COMMIT;
END PRC_AUDIT_MONTHLY_BUDGETS;
/

-- 3. Compound Trigger: Real-Time Budget Breach Check on FACT_EXPENSES DML
CREATE OR REPLACE TRIGGER TRG_CHECK_BUDGET_ON_EXPENSE
FOR INSERT OR UPDATE ON FACT_EXPENSES
COMPOUND TRIGGER
  TYPE t_pair IS RECORD (month_key VARCHAR2(7), category_id NUMBER);
  TYPE t_pair_list IS TABLE OF t_pair INDEX BY PLS_INTEGER;
  g_pairs t_pair_list;

  AFTER EACH ROW IS
  BEGIN
    g_pairs(g_pairs.COUNT + 1).month_key := :NEW.MONTH_KEY;
    g_pairs(g_pairs.COUNT).category_id := :NEW.CATEGORY_ID;
  END AFTER EACH ROW;

  AFTER STATEMENT IS
    v_cat_name VARCHAR2(40);
    v_status   VARCHAR2(10);
  BEGIN
    FOR i IN 1 .. g_pairs.COUNT LOOP
      SELECT CATEGORY_NAME INTO v_cat_name
      FROM DIM_CATEGORY WHERE CATEGORY_ID = g_pairs(i).category_id;

      v_status := FN_CHECK_BUDGET_STATUS(g_pairs(i).month_key, v_cat_name);
      IF v_status = 'BREACH' THEN
        DBMS_OUTPUT.PUT_LINE(
          'REAL-TIME TRIGGER ALERT -> ' || g_pairs(i).month_key ||
          ' / ' || v_cat_name || ' is now in BREACH status.'
        );
      END IF;
    END LOOP;
  END AFTER STATEMENT;
END TRG_CHECK_BUDGET_ON_EXPENSE;
/

-- 4. Execute Verification Audit
BEGIN
  PRC_AUDIT_MONTHLY_BUDGETS('2026-10');
  PRC_AUDIT_MONTHLY_BUDGETS('2026-12');
END;
/

SELECT MONTH_KEY, CATEGORY_NAME, NET_SPEND_INR, BUDGET_LIMIT_INR, UTILIZATION_PCT, STATUS_CODE, ALERT_MESSAGE
FROM LOG_BUDGET_ALERTS
ORDER BY MONTH_KEY, STATUS_CODE;
