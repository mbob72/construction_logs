# Manual API Check

This document describes how to manually verify the backend API using `curl`.

The backend exposes a tRPC endpoint:

```bash
http://localhost:3000/trpc
```

The application uses a demo-session mechanism. Public procedures can be called without a user header. Protected procedures require:

```http
x-demo-user-id: <uuid>
```

## 1. Start the project

From the project root:

```bash
docker compose down -v --remove-orphans
docker compose up --build
```

Expected result:

* PostgreSQL container starts;
* API container starts;
* migrations are applied;
* seed is executed;
* backend is available on port `3000`.

## 2. Prepare shell variables

```bash
BASE="http://localhost:3000/trpc"

USER1="89e32753-0cfb-459e-a257-bd3fe9507a99"
USER2="b1c9c522-94cb-4924-93bc-c3b6aa5712de"

echo "USER1=[$USER1]"
echo "USER2=[$USER2]"
```

If these user ids are not available in the current database, get real ids from `demoUsers.list`:

```bash
curl -s "$BASE/demoUsers.list" | jq
```

Then assign two existing ids manually.

## 3. Check public procedure: `demoUsers.list`

```bash
curl -s "$BASE/demoUsers.list" | jq
```

Expected result: list of demo users.

Example shape:

```json
{
  "result": {
    "data": [
      {
        "id": "...",
        "fullName": "Иван Петров",
        "role": "foreman"
      }
    ]
  }
}
```

## 4. Check protected procedure without user header

```bash
curl -s "$BASE/workTypes.list" | jq
```

Expected result: authorization error.

Example shape:

```json
{
  "error": {
    "data": {
      "code": "UNAUTHORIZED",
      "appCode": "DEMO_USER_REQUIRED"
    }
  }
}
```

This verifies that protected procedures require `x-demo-user-id`.

## 5. Check protected procedure with user header

```bash
curl -s \
  -H "x-demo-user-id: $USER1" \
  "$BASE/workTypes.list" | jq
```

Expected result: list of active work types.

Save one work type id:

```bash
WORK_TYPE_ID=$(curl -s \
  -H "x-demo-user-id: $USER1" \
  "$BASE/workTypes.list" \
  | jq -r '.result.data[0].id')

echo "WORK_TYPE_ID=[$WORK_TYPE_ID]"
```

Expected result: non-empty UUID.

## 6. Create work log entry

```bash
CREATE_RESPONSE=$(curl -s -X POST "$BASE/workLogs.create" \
  -H "Content-Type: application/json" \
  -H "x-demo-user-id: $USER1" \
  -d "{
    \"workDate\": \"2026-06-01\",
    \"workTypeId\": \"$WORK_TYPE_ID\",
    \"volume\": \"24\",
    \"executorFullName\": \"Иван Петров\",
    \"notes\": \"Manual test entry from USER1\"
  }")

echo "$CREATE_RESPONSE" | jq
```

Expected result: created work log entry.

Save entry id and version:

```bash
ENTRY_ID=$(echo "$CREATE_RESPONSE" | jq -r '.result.data.id')
VERSION=$(echo "$CREATE_RESPONSE" | jq -r '.result.data.version')

echo "ENTRY_ID=[$ENTRY_ID]"
echo "VERSION=[$VERSION]"
```

Expected result:

```bash
VERSION=[1]
```

## 7. Get work log entry by id

```bash
curl -s -G "$BASE/workLogs.getById" \
  -H "x-demo-user-id: $USER1" \
  --data-urlencode "input={\"id\":\"$ENTRY_ID\"}" \
  | jq
```

Expected result: the created entry.

## 8. Check work logs list

```bash
LIST_RESPONSE=$(curl -s -G "$BASE/workLogs.list" \
  -H "x-demo-user-id: $USER1" \
  --data-urlencode 'input={"page":1,"pageSize":10,"dateFrom":"2026-06-01","dateTo":"2026-06-01"}')

echo "$LIST_RESPONSE" | jq
```

Expected result:

* list contains the created entry;
* response contains `revision`.

Save revision:

```bash
REVISION=$(echo "$LIST_RESPONSE" | jq -r '.result.data.revision')

echo "REVISION=[$REVISION]"
```

Expected result: numeric revision, for example:

```bash
REVISION=[2]
```

If `REVISION` is empty or `null`, inspect the response:

```bash
echo "$LIST_RESPONSE" | jq
```

## 9. Check dirty status before changes

```bash
curl -s -G "$BASE/workLogs.status" \
  -H "x-demo-user-id: $USER1" \
  --data-urlencode "input={\"knownRevision\":\"$REVISION\"}" \
  | jq
```

Expected result:

```json
{
  "result": {
    "data": {
      "dirty": false,
      "currentRevision": "..."
    }
  }
}
```

This verifies that the list is not dirty when the client has the current revision.

## 10. Update entry by USER1

```bash
UPDATE_RESPONSE=$(curl -s -X POST "$BASE/workLogs.update" \
  -H "Content-Type: application/json" \
  -H "x-demo-user-id: $USER1" \
  -d "{
    \"id\": \"$ENTRY_ID\",
    \"version\": $VERSION,
    \"volume\": \"30\",
    \"notes\": \"Updated by USER1\"
  }")

echo "$UPDATE_RESPONSE" | jq
```

Expected result: successful update.

Save new version:

```bash
NEW_VERSION=$(echo "$UPDATE_RESPONSE" | jq -r '.result.data.version')

echo "NEW_VERSION=[$NEW_VERSION]"
```

Expected result:

```bash
NEW_VERSION=[2]
```

## 11. Check dirty status after update

Use the old `REVISION` saved before the update:

```bash
curl -s -G "$BASE/workLogs.status" \
  -H "x-demo-user-id: $USER1" \
  --data-urlencode "input={\"knownRevision\":\"$REVISION\"}" \
  | jq
```

Expected result:

```json
{
  "result": {
    "data": {
      "dirty": true,
      "currentRevision": "..."
    }
  }
}
```

This verifies that `journal_state.revision` was incremented after the update.

## 12. Check optimistic concurrency conflict

USER2 tries to update the same entry using the old version.

```bash
curl -s -X POST "$BASE/workLogs.update" \
  -H "Content-Type: application/json" \
  -H "x-demo-user-id: $USER2" \
  -d "{
    \"id\": \"$ENTRY_ID\",
    \"version\": $VERSION,
    \"volume\": \"31\",
    \"notes\": \"Conflicting update from USER2\"
  }" | jq
```

Expected result:

```json
{
  "error": {
    "data": {
      "code": "CONFLICT",
      "appCode": "VERSION_CONFLICT"
    }
  }
}
```

This verifies optimistic concurrency control.

The backend should update a record only when both `id` and `version` match the current database state.

## 13. Update entry by USER2 with actual version

Now USER2 updates the entry using `NEW_VERSION`.

```bash
USER2_UPDATE_RESPONSE=$(curl -s -X POST "$BASE/workLogs.update" \
  -H "Content-Type: application/json" \
  -H "x-demo-user-id: $USER2" \
  -d "{
    \"id\": \"$ENTRY_ID\",
    \"version\": $NEW_VERSION,
    \"volume\": \"35\",
    \"notes\": \"Valid update from USER2\"
  }")

echo "$USER2_UPDATE_RESPONSE" | jq
```

Expected result: successful update.

Save final version:

```bash
FINAL_VERSION=$(echo "$USER2_UPDATE_RESPONSE" | jq -r '.result.data.version')

echo "FINAL_VERSION=[$FINAL_VERSION]"
```

Expected result:

```bash
FINAL_VERSION=[3]
```

## 14. Check entry after USER2 update

```bash
curl -s -G "$BASE/workLogs.getById" \
  -H "x-demo-user-id: $USER1" \
  --data-urlencode "input={\"id\":\"$ENTRY_ID\"}" \
  | jq
```

Expected result:

* `volume` is updated;
* `notes` equals `Valid update from USER2`;
* `version` equals `3`.

## 15. Delete entry

```bash
DELETE_RESPONSE=$(curl -s -X POST "$BASE/workLogs.delete" \
  -H "Content-Type: application/json" \
  -H "x-demo-user-id: $USER1" \
  -d "{
    \"id\": \"$ENTRY_ID\"
  }")

echo "$DELETE_RESPONSE" | jq
```

Expected result:

```json
{
  "result": {
    "data": {
      "id": "..."
    }
  }
}
```

## 16. Check getById after delete

```bash
curl -s -G "$BASE/workLogs.getById" \
  -H "x-demo-user-id: $USER1" \
  --data-urlencode "input={\"id\":\"$ENTRY_ID\"}" \
  | jq
```

Expected result:

```json
{
  "error": {
    "data": {
      "code": "NOT_FOUND",
      "appCode": "WORK_LOG_NOT_FOUND"
    }
  }
}
```

## 17. Final checklist

Manual backend verification is successful if all items are true:

```txt
[ ] docker compose up --build starts PostgreSQL and API
[ ] demoUsers.list works without x-demo-user-id
[ ] workTypes.list without x-demo-user-id returns DEMO_USER_REQUIRED
[ ] workTypes.list with x-demo-user-id returns work types
[ ] workLogs.create creates an entry
[ ] workLogs.getById returns the created entry
[ ] workLogs.list returns the created entry and revision
[ ] workLogs.status returns dirty=false for current revision
[ ] workLogs.update increases version
[ ] workLogs.status returns dirty=true after update
[ ] update with stale version returns VERSION_CONFLICT
[ ] update with actual version succeeds
[ ] workLogs.delete deletes entry
[ ] workLogs.getById after delete returns WORK_LOG_NOT_FOUND
```

## Notes about tRPC curl format

For this backend, POST body should be sent directly as the input object:

```json
{
  "id": "...",
  "version": 1
}
```

Do not wrap it into:

```json
{
  "json": {
    "id": "...",
    "version": 1
  }
}
```

For GET requests, use:

```bash
--data-urlencode 'input={"id":"..."}'
```

The response data is available at:

```bash
.result.data
```

not at:

```bash
.result.data.json
```
