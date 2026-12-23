import { notifyOrderPlaced } from "./whatsapp.js";

// Marks an online order as paid. Safe to call more than once (browser and webhook both call it):
// only the first call changes the order and sends the message.
export async function markPaid(admin, razorpayOrderId, razorpayPaymentId) {
  const { data: updated, error } = await admin
    .from("orders")
    .update({ status: "new", razorpay_payment_id: razorpayPaymentId })
    .eq("razorpay_order_id", razorpayOrderId)
    .eq("status", "pending_payment")
    .select("*");
  if (error) throw error;
  if (updated && updated.length > 0) {
    await notifyOrderPlaced(updated[0]);
    return updated[0];
  }
  const { data: existing } = await admin.from("orders").select("*").eq("razorpay_order_id", razorpayOrderId).maybeSingle();
  return existing || null;
}
