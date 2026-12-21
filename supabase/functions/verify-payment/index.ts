import { verifyPayment } from '../_shared/payments.ts';
import { makeDeps } from '../_shared/deps.ts';

const deps = makeDeps();
Deno.serve((req) => verifyPayment(req, deps));
