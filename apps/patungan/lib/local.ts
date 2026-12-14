"use client";

import { createLocalIdentity } from "@bareng/app-kit/local";
export type { Me } from "@bareng/app-kit/local";

export const { loadMe, saveMe, clearMe, loadLastName, loadAdminToken, saveAdminToken } = createLocalIdentity("patungan");
