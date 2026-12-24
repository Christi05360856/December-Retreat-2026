export interface CheckInPerson {
  id: string;
  participantId: string;
  firstName: string;
  lastName: string;
  type: "adult" | "child";
  status: string;
  assembly: string;
  region: string;
  attendeeType: string;
  phone: string | null;
  hostel: string | null;
  checkedIn: boolean;
  checkedInAt: string | null;
  checkedInBy: string | null;
}

export interface CheckInResult {
  person: CheckInPerson;
  family: CheckInPerson[];
  alreadyCheckedIn: boolean;
  action: "checked_in" | "already" | "undone";
}
