# Template System

Shelf has two distinct template concepts. They serve different purposes and should not be confused.

| | Item Templates ("Task Templates"; formerly Task Bank) | List Templates (Wizards) |
|---|---|---|
| **What** | Reusable single task definitions | Opinionated full-list creation flows |
| **Scope** | One task | An entire list + N tasks |
| **Created by** | Any user (or seeded) | Developers (defined in config) |
| **API** | `/api/item-templates` | `/api/list-templates` |

---

## Item Templates ("Task Templates"; formerly Task Bank)

### Purpose

Prevent users typing the same task names repeatedly. Searching "bench press" returns a pre-defined template with default parameters; the user customises and adds it to their list.

### Visibility

- **Public** — discoverable by any user, sorted by `usageCount`
- **Private** — only visible to the creator

### Categories

`exercise` · `chore` · `shopping-item` · `project-task` · `general`

### defaultMetadata

Templates carry suggested parameters. When added to a list, a `Task` is created with these as defaults, which the user can override per-instance.

```typescript
defaultMetadata: {
  sets: 4,
  reps: 8,
  duration: 60,       // seconds
  restTime: 90,       // seconds between sets
  equipment: 'barbell',
}
```

### Creating a Task from a Template

1. Client calls `POST /api/tasks` with `templateRef: <templateId>` and `metadata` overrides
2. Backend creates the Task and increments `ItemTemplate.usageCount`

### Seeded Templates

Run `node src/scripts/seedItemTemplates.js` from `backend/` to seed:
- 10 common exercises (bench press, squat, deadlift, pull-up, …)
- 5 common chores (vacuum, laundry, dishwasher, …)
- 5 shopping items (milk, bread, eggs, …)

All seeded as public templates.

---

## List Templates (Wizards)

### Purpose

Structured creation flows that generate a complete `List` with opinionated `Task` sets. Reduces friction for common use cases.

### Current Wizards

**Household Chores (`household-chores`)**
- User selects rooms (kitchen, bathroom, bedroom, …)
- User selects which chores apply per room
- User can set recurrence per task and share the list with household members
- Produces: 1 List + N Tasks with `listTemplateType = 'household-chores'` and `listTemplateTaskKey` per task

**Workout Builder**
- Guided phase → day → exercise selection
- Produces: 1 List per phase, 1 Task per day, N Tasks per exercise

**Daily Plan Wizard**
- Not a list-template in the API sense — it creates/updates a `DailyPlan`
- See [planning.md](planning.md) for details

### Configuration

List template definitions are in `backend/src/config/listTemplates.js`. Each template defines:
- `type` — unique string key
- `name`, `description`, `icon`
- `listType` — which `List.type` to set
- `supportsSharing` — whether the UI offers sharing options
- `rooms[]` — for room-based templates
- `suggestedTasks[]` — pre-defined tasks with recurrence and effort estimates

### API

```
GET  /api/list-templates                    — all template definitions
GET  /api/list-templates/:type              — single template definition
POST /api/list-templates/create             — create list from template
```

**Create body:**
```json
{
  "templateType": "household-chores",
  "name": "Home Chores",
  "sharedWith": ["userId1", "userId2"],
  "rooms": { "kitchen": 1, "bathroom": 2 },
  "selectedTasks": ["clean_kitchen", "vacuum_living_room"],
  "taskCustomizations": {
    "clean_kitchen": { "effort": 30, "recurrence": "weekly" }
  }
}
```

---

## Related Documents

- [Task & List System](task-list-system.md)
- [Data Models — ItemTemplate](../architecture/data-models.md#itemtemplate)
- [API Reference — Item Templates](../architecture/api-reference.md#item-templates-task-bank)
- [API Reference — List Templates](../architecture/api-reference.md#list-templates)
