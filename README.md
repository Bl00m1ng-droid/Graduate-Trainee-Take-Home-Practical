# Wiremit Transfers Service

Graduate Trainee (Engineering) take-home practical.

## Where I focused and why

I attempted every task and got each part working, then spent most of my time on three areas. These are the same principles I follow in my projects at school.

- **Backend: validated APIs.** Every endpoint checks its input before touching the database and answers with a clear message and the right status code (400, 404, 409). The fee calculation is covered by unit tests, and the endpoints are covered by automated tests, including invalid input.
- **Frontend: a simple, easy-to-understand interface.** One React page lets a user choose a sender and recipient, enter an amount, see the result, view their transfers, filter by status and cancel a pending transfer. It is a single readable component, and it shows the server's error messages as they are.
- **Data: a careful database.** The schema uses suitable data types, primary and foreign keys and constraints. The database itself enforces the amount limits, the allowed statuses and that `total = amount + fee`, so bad data is rejected even if the application has a bug.

## Tech stack

| Part | Technology |
|---|---|
| API | Node.js with Express |
| Database | PostgreSQL |
| Frontend | React (Vite), HTML and CSS |
| Run anywhere | Docker and Docker Compose |

I split the project into `backend`, `frontend` and `db` so that each folder has one job. This makes the code easier to read and to find things in, and it lets each part be changed, tested and run on its own.

## API endpoints

| Method and path | What it does |
|---|---|
| `GET /health` | Returns `{"status":"ok"}`, or 503 if the database cannot be reached |
| `POST /transfers` | Validates the input, calculates the fee and total, saves a PENDING transfer and returns 201. Returns 400 with a clear message for invalid input |
| `GET /transfers/:id` | Returns one transfer, or 404 |
| `PATCH /transfers/:id/cancel` | Cancels a PENDING transfer. Returns 409 if it is not PENDING, 404 if it does not exist |
| `GET /customers/:id/transfers` | Lists a customer's transfers, newest first. Supports an optional `?status=` filter |
| `GET /customers`, `GET /customers/:id/recipients` | Extra endpoints used by the web page |

## Decisions and assumptions

- **Fee bugs fixed.** The original function used `0.3` instead of `0.03`, wrote `fee == 2` (a comparison) instead of assigning, rounded to a whole number so the cents were lost, and used floating point for money. The new version calculates in whole cents and rounds half up.
- A customer that does not exist, or a recipient that does not belong to the customer, returns **400**, because the brief asks for 400 on invalid input.
- Cancelling uses a single `UPDATE ... WHERE transfer_status = 'PENDING'`, so two requests arriving at the same time cannot both cancel the same transfer.
- The database also enforces that a recipient belongs to the sender, using a composite foreign key.
- Query (b) counts transfers of every status. To count only completed transfers, add `AND t.transfer_status = 'PAID'`.

## Not finished

- No authentication: anyone can act as any customer.
- No pagination on the transfers list.
- The web page has no automated tests.

