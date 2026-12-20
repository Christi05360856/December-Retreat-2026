export interface CardPerson {
  participantId: string;
  firstName: string;
  lastName: string;
}

export interface FamilyCard {
  groupId: string;
  familyId: string | null;
  status: "active" | "revoked";
  /* Family hostel. null until the guardian's gender is known. */
  hostel: string | null;
  guardian: CardPerson;
  children: CardPerson[];
}
