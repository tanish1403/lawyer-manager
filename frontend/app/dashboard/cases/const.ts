import { Case } from "./types";

export const SAMPLE_CASES: Case[] = [
  {
    caseId: 1,
    caseType: "Immigration",
    caseTitle: "John Doe's Immigration Case",
    casePriority: "High",
    createdAt: "2024-03-15",
    updatedAt: "2024-03-15",
    caseCreatedById: "1",
    caseIntakeFormData: {},
    caseContacts: [],
    caseClientRelations: [
      {
        caseId: 1,
        clientId: 1,
        client: {
          clientId: 1,
          name: "John Doe",
          email: "john.doe@example.com",
          createdAt: "2024-03-15",
          updatedAt: "2024-03-15",
        },
      },
    ],
    caseLawyerRelations: [
      {
        lawyer: {
          user: {
            name: "Jane Smith",
            email: "jane.smith@example.com",
          },
          barNumber: "123456",
          licenseState: "CA",
          yearsOfExperience: 5,
        },
      },
    ],
    caseCreatedBy: {
      name: "Alice Smith",
      email: "alice.smith@example.com",
    },
  },
  {
    caseId: 2,
    caseType: "Family Law",
    casePriority: "Medium",
    caseTitle: "Alice Johnson's Family Law Case",
    createdAt: "2024-03-14",
    updatedAt: "2024-03-14",
    caseCreatedById: "1",
    caseIntakeFormData: {},
    caseContacts: [],
    caseClientRelations: [
      {
        caseId: 2,
        clientId: 1,
        client: {
          clientId: 1,
          name: "Alice Johnson",
          email: "alice.johnson@example.com",
          createdAt: "2024-03-14",
          updatedAt: "2024-03-14",
        },
      },
    ],
    caseLawyerRelations: [
      {
        lawyer: {
          user: {
            name: "Bob Wilson",
            email: "bob.wilson@example.com",
          },
          barNumber: "123456",
          licenseState: "CA",
          yearsOfExperience: 5,
        },
      },
    ],
    caseCreatedBy: {
      name: "Alice Smith",
      email: "alice.smith@example.com",
    },
  },
];
