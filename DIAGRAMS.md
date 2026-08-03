# AI Agent Control Tower — Diagrams

## 1. Architecture Diagram

```mermaid
graph TD
  AG["AI Agents<br/>(Scrum Team, APA, Legacy Modernizer...)"]
  AG -->|1. register| REG[Agent Registry]
  AG -->|2. every action| POL[Policy / RBAC Engine]
  POL --> REG
  POL -->|needs sign-off| HUM[Human Approver]
  HUM --> POL
  POL -->|allow / deny| AG
  POL --> AUD[(Audit Log)]
  MON[Monitoring + Alerts] --> AUD
  KILL[Kill-switch] --> AG
  DASH["Dashboard<br/>(Delivery + Security)"] --> REG
  DASH --> AUD
  DASH --> MON
  DASH --> KILL
```

## 2. Process Flow Diagram (how one agent action is governed)

```mermaid
flowchart TD
  S[Agent wants to take an action] --> R{Agent registered?}
  R -- No --> BLK[Block + alert]
  R -- Yes --> P{Policy allows it?}
  P -- No --> DENY[Deny + log]
  P -- Needs approval --> H{Human approves?}
  H -- No --> DENY
  H -- Yes --> DO[Action runs]
  P -- Yes --> DO
  DO --> L[Write to Audit Log]
  L --> M[Show on Dashboard / Monitor]
```
