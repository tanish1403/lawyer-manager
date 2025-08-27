export interface Case {
  caseId: number;
  caseType: string;
  casePriority: string;
  caseTitle: string;
  caseCreatedById: string;
  caseCreatedBy: {
    name: string;
    email: string;
  };
  // New field for many-to-many law firm relations
  caseLawFirmRelations?: {
    lawFirmId: number;
    lawFirm: {
      lawFirmId: number;
      name?: string;
    };
  }[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  caseIntakeFormData: any | null;
  caseContacts: {
    name: string;
    email: string;
    createdAt: string;
  }[];
  createdAt: string;
  updatedAt: string;
  caseClientRelations: {
    caseId: number;
    clientId: number;
    client: {
      clientId: number;
      name: string;
      email: string;
      createdAt: string;
      updatedAt: string;
    };
  }[];
  caseLawyerRelations: {
    lawyer: {
      user: {
        name: string;
        email: string;
      };
      barNumber: string;
      licenseState: string;
      yearsOfExperience: number;
    };
  }[];
}
