"use client";

import { useQueryStates } from "nuqs";
import { settingsParams } from "../params";

export const useSettingsParams = () => useQueryStates(settingsParams);
