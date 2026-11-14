export type PaymentStatus = "unpaid" | "submitted" | "confirmed";

export type MatchGuest = {
  guestId: string;
  name: string;
  status: "yes" | "no";
  paymentStatus: PaymentStatus;
};

export type MatchBase = {
  id: string;
  title: string;
  date: string;
  time: string;
  endTime: string | null;
  location: string;
  locationUrl: string | null;
  courtBillUrl: string | null;
  status: "open" | "closed";
  rsvpLocked: boolean;
};

export type MatchExpense = {
  courtFee: number;
  shuttleFee: number;
  totalAmount: number;
  feePerPerson: number;
};
