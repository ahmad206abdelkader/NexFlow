export const claimWorkflowSaveSubmission = (
  inFlight: { current: boolean },
  mutationIsPending: boolean,
) => {
  if (inFlight.current || mutationIsPending) {
    return false;
  }
  inFlight.current = true;
  return true;
};
