export type ShareRole = "viewer" | "editor";
export type AccessRole = "owner" | ShareRole;

export type User = {
  id: string;
  email: string;
  name: string;
};

export type DocumentRecord = {
  id: string;
  title: string;
  content: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  updatedBy: string;
};

export type DocumentListItem = {
  id: string;
  title: string;
  ownerId: string;
  ownerName: string;
  updatedAt: string;
  updatedByName: string;
  access: AccessRole;
  preview: string;
};

export type ShareRecord = {
  userId: string;
  name: string;
  email: string;
  role: ShareRole;
};
