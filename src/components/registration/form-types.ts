export interface GuardianForm {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  gender: string;
  attendeeType: string;
  region: string;
  assembly: string;
  dobMonth: string;
  dobDay: string;
}

export interface ChildForm {
  key: string;
  firstName: string;
  lastName: string;
  dobMonth: string;
  dobDay: string;
}

export type ChildrenChoice = "unset" | "yes" | "no";

export interface FormState {
  guardian: GuardianForm;
  choice: ChildrenChoice;
  kids: ChildForm[];
}

export type FieldErrors = Record<string, string>;

export function randomKey(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function newChild(): ChildForm {
  return {
    key: randomKey(),
    firstName: "",
    lastName: "",
    dobMonth: "",
    dobDay: "",
  };
}

export const initialForm: FormState = {
  guardian: {
    firstName: "",
    lastName: "",
    phone: "",
    email: "",
    gender: "",
    attendeeType: "",
    region: "",
    assembly: "",
    dobMonth: "",
    dobDay: "",
  },
  choice: "unset",
  kids: [],
};
