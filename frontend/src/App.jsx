import { useEffect, useState } from "react";

const API = import.meta.env.VITE_API_URL || "http://localhost:4000";

// fetch wrapper: returns the JSON, or throws an Error with the server's message
async function api(path, options) {
  const res = await fetch(API + path, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
}

export default function App() {
  const [customers, setCustomers] = useState([]);
  const [customerId, setCustomerId] = useState("");
  const [recipients, setRecipients] = useState([]);
  const [recipientId, setRecipientId] = useState("");
  const [amount, setAmount] = useState("");
  const [status, setStatus] = useState(""); // filter for the list ("" = all)
  const [transfers, setTransfers] = useState([]);
  const [message, setMessage] = useState(null); // { ok: true/false, text }

  const fail = (error) => setMessage({ ok: false, text: error.message });

  function loadTransfers() {
    if (!customerId) return;
    api(`/customers/${customerId}/transfers${status ? `?status=${status}` : ""}`)
      .then(setTransfers)
      .catch(fail);
  }

  // 1. load the customers once
  useEffect(() => {
    api("/customers")
      .then((list) => {
        setCustomers(list);
        if (list.length > 0) setCustomerId(list[0].cust_id);
      })
      .catch(fail);
  }, []);

  // 2. when the customer changes, load their recipients
  useEffect(() => {
    if (!customerId) return;
    api(`/customers/${customerId}/recipients`)
      .then((list) => {
        setRecipients(list);
        setRecipientId(list.length > 0 ? list[0].recipient_id : "");
      })
      .catch(fail);
  }, [customerId]);

  // 3. reload the transfer list when the customer or the filter changes
  useEffect(loadTransfers, [customerId, status]);

  async function sendTransfer(event) {
    event.preventDefault();
    try {
      const transfer = await api("/transfers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: Number(customerId),
          recipientId: Number(recipientId),
          amount: Number(amount),
        }),
      });
      setMessage({ ok: true, text: `Transfer #${transfer.transfer_id} created. You pay $${transfer.total} (fee $${transfer.fee}).` });
      setAmount("");
      loadTransfers();
    } catch (error) {
      fail(error); // shows the server's validation message
    }
  }

  async function cancelTransfer(id) {
    try {
      await api(`/transfers/${id}/cancel`, { method: "PATCH" });
      setMessage({ ok: true, text: `Transfer #${id} cancelled.` });
    } catch (error) {
      fail(error);
    }
    loadTransfers();
  }

  return (
    <main>
      <h1>Wiremit transfers</h1>
      <p className="hint">Fee: 3% of the amount, minimum $2.00. Amounts from $10 to $1,000.</p>

      <form onSubmit={sendTransfer}>
        <label>
          Sender
          <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
            {customers.map((c) => (
              <option key={c.cust_id} value={c.cust_id}>{c.first_name} {c.last_name}</option>
            ))}
          </select>
        </label>

        <label>
          Recipient
          <select value={recipientId} onChange={(e) => setRecipientId(e.target.value)}>
            {recipients.length === 0 && <option value="">No saved recipients</option>}
            {recipients.map((r) => (
              <option key={r.recipient_id} value={r.recipient_id}>{r.first_name} {r.last_name}</option>
            ))}
          </select>
        </label>

        <label>
          Amount (USD)
          <input type="number" step="0.01" placeholder="100.00" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </label>

        <button type="submit">Send transfer</button>
      </form>

      {message && <p className={message.ok ? "msg ok" : "msg err"}>{message.text}</p>}

      <div className="list-header">
        <h2>Transfers</h2>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          <option>PENDING</option>
          <option>PAID</option>
          <option>FAILED</option>
          <option>CANCELLED</option>
        </select>
      </div>

      <table>
        <thead>
          <tr><th>ID</th><th>Date</th><th>Amount</th><th>Fee</th><th>Total</th><th>Status</th><th></th></tr>
        </thead>
        <tbody>
          {transfers.map((t) => (
            <tr key={t.transfer_id}>
              <td>#{t.transfer_id}</td>
              <td>{new Date(t.created_at).toLocaleString()}</td>
              <td>${t.amount}</td>
              <td>${t.fee}</td>
              <td>${t.total}</td>
              <td><span className={`badge ${t.transfer_status}`}>{t.transfer_status}</span></td>
              <td>
                {t.transfer_status === "PENDING" && (
                  <button type="button" className="cancel" onClick={() => cancelTransfer(t.transfer_id)}>Cancel</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {transfers.length === 0 && <p className="hint">No transfers to show.</p>}
    </main>
  );
}
