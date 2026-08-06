-- Harden uniqueness on Quote / Review / Payment.
--
-- These constraints back the race-condition fixes in
--   src/app/api/quotes/route.ts      (HIGH-4: parallel quote posts)
--   src/app/api/reviews/route.ts     (HIGH-5: parallel review posts)
--   src/app/api/payments/callback/route.ts (MED-8: findUnique by checkout id)
--
-- The partial unique index at the bottom defends against the STK-push
-- race (HIGH-3): at most one PENDING payment per job. Prisma 6 doesn't
-- express `where:` in @@unique, so we add it here as raw SQL.

-- CreateIndex
CREATE UNIQUE INDEX "Payment_checkoutRequestId_key" ON "Payment"("checkoutRequestId");

-- CreateIndex
CREATE UNIQUE INDEX "Quote_jobId_contractorId_key" ON "Quote"("jobId", "contractorId");

-- CreateIndex
CREATE UNIQUE INDEX "Review_jobId_authorId_key" ON "Review"("jobId", "authorId");

-- CreateIndex (partial)
-- A job can have any number of FAILED/legacy payments and at most one
-- terminal SUCCESS, but only one PENDING in-flight at a time. Two
-- concurrent STK pushes both calling Daraja will race to insert; the
-- second one fails with P2002 on this index and is mapped to a 409.
CREATE UNIQUE INDEX "one_pending_payment_per_job"
  ON "Payment"("jobId") WHERE status = 'PENDING';