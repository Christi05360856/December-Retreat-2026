export interface CardPerson {
  participantId: string;
  firstName: string;
  lastName: string;
}

export interface FamilyCard {
  groupId: string;
  familyId: string;
  status: "active" | "revoked";
  guardian: CardPerson;
  children: CardPerson[];
}
