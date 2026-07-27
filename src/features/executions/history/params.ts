import {
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
} from "nuqs/server";
import { PAGINATION } from "@/config/constants";
import { executionStatusFilterValues } from "./schema";

export const executionsParams = {
  page: parseAsInteger
    .withDefault(PAGINATION.DEFAULT_PAGE)
    .withOptions({ clearOnDefault: true }),
  pageSize: parseAsInteger
    .withDefault(PAGINATION.DEFAULT_PAGE_SIZE)
    .withOptions({ clearOnDefault: true }),
  search: parseAsString.withDefault("").withOptions({ clearOnDefault: true }),
  status: parseAsStringLiteral(executionStatusFilterValues)
    .withDefault("ALL")
    .withOptions({ clearOnDefault: true }),
  workflowId: parseAsString
    .withDefault("")
    .withOptions({ clearOnDefault: true }),
};
