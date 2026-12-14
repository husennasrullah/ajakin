"use client";

import { createLocalIdentity } from "@bareng/app-kit/local";
export type { Me } from "@bareng/app-kit/local";

export const { loadMe, saveMe, loadLastName, loadAdminToken, saveAdminToken } = createLocalIdentity("sepakat");
