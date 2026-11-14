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

export type HostMatch = MatchBase & { createdBy: string | null };

export type Payee = {
  name: string | null;
  bankId: string | null;
  bankAccount: string | null;
  bankAccountName: string | null;
};

export type PublicMatchData = {
  match: MatchBase;
  guests: MatchGuest[];
  expense: MatchExpense | null;
  payee: Payee | null;
};

export type Payer = {
  key: string;
  id: string;
  name: string;
  amount: number;
  status: PaymentStatus;
};

export type LedgerMatch = {
  matchId: string;
  matchDate: string;
  matchTime: string;
  matchEndTime: string | null;
  location: string;
  courtFee: number;
  shuttleFee: number;
  totalAmount: number;
  feePerPerson: number;
  payers: Payer[];
};

export type HostMatchListItem = {
  id: string;
  title: string;
  date: string;
  time: string;
  endTime: string | null;
  location: string;
  status: "open" | "closed";
  rsvpLocked: boolean;
  attendees: number;
};

export type ProfileRow = {
  name: string;
  username: string;
  email: string;
  bankId: string | null;
  bankAccount: string | null;
  bankAccountName: string | null;
  avatarUrl: string | null;
};

export type VenueOption = {
  id: string;
  name: string;
  address: string | null;
  mapsUrl: string | null;
};

export type Venue = VenueOption & { userId: string };



