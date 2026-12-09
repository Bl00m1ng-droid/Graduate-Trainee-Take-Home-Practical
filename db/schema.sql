DROP TABLE IF EXISTS transfers;
DROP TABLE IF EXISTS recipients;
DROP TABLE IF EXISTS customers;
CREATE TABLE customers(
    cust_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone TEXT NOT NULL CHECK (phone ~ '^\+[1-9][0-9]{6,14}$')
);

CREATE TABLE recipients(
    recipient_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    customer_id INTEGER NOT NULL,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone TEXT NOT NULL CHECK (phone ~ '^\+[1-9][0-9]{6,14}$'),

    CONSTRAINT fk_recipient_customer
        Foreign Key (customer_id) REFERENCES customers(cust_id)

);

CREATE TABLE transfers (
    transfer_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    customer_id INTEGER NOT NULL,
    recipient_id INTEGER NOT NULL,
    amount NUMERIC(10,2) NOT NULL CHECK(amount BETWEEN 10.00 AND 1000.00),
    fee NUMERIC(10,2) NOT NULL CHECK(fee >= 2.00),
    total NUMERIC(10,2) NOT NULL CHECK(total = amount + fee),
    transfer_status VARCHAR(20) NOT NULL CHECK(transfer_status IN('PENDING','PAID','FAILED','CANCELLED')),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_transfer_customer
        FOREIGN KEY (customer_id) REFERENCES customers(cust_id),

    CONSTRAINT fk_transfer_recipient
        FOREIGN KEY (recipient_id) REFERENCES recipients(recipient_id)

);

INSERT INTO customers(first_name,last_name,email,phone) VALUES
('Kris','Jane','kris@email.com','+263787878780'),
('Stewie','Griffin','chrisG@email.com','+263712345678'),
('Meg','Griffin','meg@email.com','+263772345678'),
('Stan','Smith','smith@email.com','+27698005004');

INSERT INTO recipients(customer_id,first_name,last_name,email,phone) VALUES
(1,'Peter','Parker','peter@email.com','+263771111111'),
(1,'Bruce','Wayne','bruce@email.com','+263772222222'),
(2,'Clark','Kent','clark@email.com','+263773333333'),
(3,'Diana','Prince','diana@email.com','+263774444444'),
(4,'Barry','Allen','barry@email.com','+27811234567');

INSERT INTO transfers
(customer_id, recipient_id, amount, fee, total, transfer_status, created_at)
VALUES
(1,1,50.00,2.00,52.00,'PAID', NOW() - INTERVAL '10 days'),

(1,2,100.00,3.00,103.00,'PENDING', NOW() - INTERVAL '2 hours'),

(2,3,250.00,7.50,257.50,'FAILED', NOW() - INTERVAL '8 days'),

(2,3,500.00,15.00,515.00,'PAID', NOW() - INTERVAL '5 days'),

(3,4,75.00,2.25,77.25,'PENDING', NOW() - INTERVAL '3 hours'),

(3,4,900.00,27.00,927.00,'PAID', NOW() - INTERVAL '1 day'),

(4,5,20.00,2.00,22.00,'CANCELLED', NOW() - INTERVAL '4 days'),

(4,5,300.00,9.00,309.00,'PAID', NOW() - INTERVAL '12 hours'),

(1,1,750.00,22.50,772.50,'FAILED', NOW() - INTERVAL '6 hours'),

(2,3,150.00,4.50,154.50,'PAID', NOW() - INTERVAL '30 minutes');
