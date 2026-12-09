SELECT
    t.transfer_id,
    c.first_name || ' ' || c.last_name AS customer_name,
    r.first_name || ' ' || r.last_name AS recipient_name,
    t.amount,
    t.transfer_status,
    t.created_at
FROM transfers t
JOIN customers c
    ON t.customer_id = c.cust_id
JOIN recipients r
    ON t.recipient_id = r.recipient_id
WHERE t.transfer_status = 'PENDING'
  AND t.created_at < NOW() - INTERVAL '1 hour';


--(b) total amount and total fees this month per month, highest first
SELECT
    c.cust_id,
    c.first_name || ' ' || c.last_name AS customer_name,
    SUM(t.amount) AS total_amount,
    SUM(t.fee) AS total_fees
FROM customers c 
JOIN transfers t 
    ON c.cust_id = t.customer_id
WHERE DATE_TRUNC('month',t.created_at) = DATE_TRUNC('month',CURRENT_DATE)
GROUP BY 
    c.cust_id,
    customer_name
ORDER BY total_amount DESC;

--(c) Customers who have never sent a transfer
SELECT
    c.cust_id,
    c.first_name,
    c.last_name,
    c.email,
    c.phone
FROM customers c
LEFT JOIN transfers t ON c.cust_id = t.customer_id
WHERE t.transfer_id is NULL;
   