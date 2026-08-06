# Smoke test: Quotes & acceptance flow

This is the manual end-to-end smoke test for the new contractor side and
quote-acceptance features. Run this on your machine after a clean install
and after starting Docker Desktop.

## 0. Prereqs

```bash
# 1. Make sure Docker Desktop is running
docker --version

# 2. Make sure node_modules is healthy
rm -rf node_modules package-lock.json
npm install

# 3. Bring up Postgres
docker compose up -d
docker compose ps   # should show "healthy" for postgres

# 4. Apply schema
npm run db:migrate -- --name init    # or: npm run db:push

# 5. (Optional) Seed demo users — see prisma/seed.ts
npm run db:seed

# 6. Start dev server
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000).

## 1. The 12-step happy + edge case path

> **Tip:** open two browsers (or one normal + one private window) so you
> can be signed in as two users at once.

### Setup users (skip if seeded)

1. Visit `/register` and create **Client A** (role: CLIENT).
2. In another browser, create **Contractor A** (role: CONTRACTOR).
3. In a third, create **Contractor B** (role: CONTRACTOR).

### Client posts a job

4. As **Client A**, go to `/client/jobs/new` and post a job (e.g. title
   "Build a wooden deck", budget 50,000 KSh).

### Contractors submit quotes

5. As **Contractor A**, visit `/contractor/browse`. Confirm the job is
   listed. Click **Submit a quote**, enter 45,000 KSh + a short message.
6. As **Contractor B**, visit `/contractor/browse`. The same job should
   now show an **Already quoted** badge is **NOT** present for B
   (only A has quoted). Click **Submit a quote**, enter 48,000 KSh.

### Client reviews and accepts

7. As **Client A**, visit `/client/jobs`. Click the job. Confirm:
   - The header shows `2 quotes received`.
   - Both contractors' names, amounts, and messages are listed.
   - Both show a **Pending** badge and an **Accept** button.

8. Click **Accept** on **Contractor A's** quote. Confirm the prompt.
   The page should refresh.

9. After refresh, confirm:
   - The job header status is now `In progress`.
   - Contractor A's quote is `Accepted`.
   - Contractor B's quote is `Rejected` and has **no** Accept button.

10. Visit `/client/jobs` — the job should appear under the `IN_PROGRESS`
    filter (or just no longer under `OPEN`).

### Edge cases

11. **Cannot re-accept:** there should be no Accept button on the page now.
    If you try `curl` against the API directly, it should 409.

12. **Cannot double-quote:** as **Contractor A**, go back to
    `/contractor/browse/<jobId>`. You should see "Your quote" with
    status `Accepted` — no form to submit a new one.

## 2. Quick API-only checks (with curl + cookies)

```bash
# After signing in, get a session cookie from the browser dev tools and:
COOKIE="next-auth.session-token=..."

# Duplicate quote → expect 409
curl -X POST http://localhost:3000/api/quotes \
  -H "Content-Type: application/json" \
  -H "Cookie: $COOKIE" \
  -d '{"jobId":"<JOB_ID>","amount":1,"message":""}'

# Accept a quote on a non-OPEN job → expect 409
curl -X POST http://localhost:3000/api/quotes/<QUOTE_ID>/accept \
  -H "Cookie: $COOKIE"
```

### 3. Pay with M-Pesa (optional — requires Daraja sandbox + tunnel)

This step exercises `POST /api/payments/stk-push`. It only works once
`DARAJA_CONSUMER_KEY`, `DARAJA_CONSUMER_SECRET`, and `DARAJA_PASSKEY` are
filled into `.env`.

Daraja's sandbox must be able to reach our callback URL
(`/api/payments/callback`), so a localhost dev server won't work — expose
it via a tunnel:

```bash
ngrok http 3000
# Copy the https://<random>.ngrok.app URL into BASE_URL in .env, then:
#   npm run dev   # restart so the env reloads
BASE_URL="https://<your-tunnel>.ngrok.app"
```

Sign in as the **client** who owns an `IN_PROGRESS` job, then:

```bash
# Trigger STK push → expect 201 with checkoutRequestId + customerMessage
curl -X POST http://localhost:3000/api/payments/stk-push \
  -H "Content-Type: application/json" \
  -H "Cookie: $COOKIE" \
  -d '{"jobId":"<JOB_ID>","phone":"0712345678"}'
# Response shape:
#   { paymentId, checkoutRequestId, amount, message: "Check your phone..." }
```

After the call, a `Payment` row exists with `status: PENDING` and the
`checkoutRequestId` Daraja returned. In the sandbox, no real phone prompt
is sent; you can verify the wiring by POSTing a synthetic callback:

```bash
curl -X POST http://localhost:3000/api/payments/callback \
  -H "Content-Type: application/json" \
  -d '{
    "Body": {
      "stkCallback": {
        "CheckoutRequestID": "<id from above>",
        "ResultCode": 0,
        "ResultDesc": "The service request is processed successfully.",
        "CallbackMetadata": {
          "Item": [
            { "Name": "MpesaReceiptNumber", "Value": "TEST_RECEIPT_001" },
            { "Name": "Amount", "Value": 45000 }
          ]
        }
      }
    }
  }'
```

The Payment row should now be `status: SUCCESS` with `mpesaRef:
TEST_RECEIPT_001`. Refresh `/client/jobs/<JOB_ID>` and the page should
show a "Paid" badge with the receipt number.

> **Troubleshooting.** If you get `400.002.02 Invalid CallBackURL` from
> Daraja, your `BASE_URL` is not reachable from Safaricom's sandbox —
> double-check the tunnel is up and `BASE_URL` matches it exactly.

## 4. Mark complete + leave a review (Week 7)

This step closes the loop. Requires the job from §3 to be `IN_PROGRESS`
with a `SUCCESS` payment (either a real Daraja payment or the synthetic
callback posted above).

### 4a. Mark complete

13. As **Client A**, visit `/client/jobs/<JOB_ID>`. In the **Payment**
    section you should see a green **Paid** badge and a **Mark complete**
    button. Click it, confirm the prompt. The page re-renders with the
    job status badge reading **Completed**.

14. Smoke-test the guard — try the same call again (or via curl):

    ```bash
    curl -X POST http://localhost:3000/api/jobs/<JOB_ID>/complete \
      -H "Cookie: $COOKIE"
    # Expect 409 { error: "This job is not in progress" }
    ```

### 4b. Leave a review

15. Still as **Client A**, the **Your review** section appears on the
    same page once the job is COMPLETED. Enter rating `5` and a short
    comment, click **Submit review**. The page re-renders with the
    review shown in place of the form.

16. Smoke-test the duplicate guard via curl:

    ```bash
    curl -X POST http://localhost:3000/api/reviews \
      -H "Content-Type: application/json" \
      -H "Cookie: $COOKIE" \
      -d '{"jobId":"<JOB_ID>","rating":4,"comment":"another"}'
    # Expect 409 { error: "You have already reviewed this job" }
    ```

### 4c. Verify the rating surfaces

17. Sign in as **Contractor A**, visit `/contractor`. The four stat cards
    should now read Open jobs / My quotes / Accepted / **Rating: ★ 5.0
    (1 review)**.

18. Sign back in as **Client A**, visit `/client/jobs/<JOB_ID>`. Below
    the **Your review** section, the **Past reviews for Contractor A**
    section lists the one review with author "Demo Client", rating
    `5/5`, and the comment.

19. As **Contractor A**, visit `/contractor/browse/<JOB_ID>`. The
    rating should now appear next to the **Accepted** badge in the
    "Your quote" section.

> **Note.** The aggregate rating surfaces as `★ N.N (N reviews)`. While
> the count is zero, the component renders a muted "No reviews yet"
> label so the layout doesn't jump when the first review comes in.

## 5. Tear down

```bash
docker compose down          # stop Postgres, keep data
docker compose down -v       # stop and wipe data
```
