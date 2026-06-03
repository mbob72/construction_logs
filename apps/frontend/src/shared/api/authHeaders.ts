const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

let selectedDemoUserId: string | null = null;

export function setSelectedDemoUserId(userId: string | null) {
  selectedDemoUserId = userId;
}

export function getAuthHeaders(): Record<string, string> {
  return selectedDemoUserId && uuidPattern.test(selectedDemoUserId) ? { 'x-demo-user-id': selectedDemoUserId } : {};
}
