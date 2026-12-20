# Connector Rules, Semantic Patterns & Complexity Budgets

## 1. Six Mandatory Connector Rules (From `diagram-design` §6)
1. **Orthogonal only**: Between off-axis nodes, route rounded right-angle elbows (`r=8`, minimum `r=6` in tight layouts). Straight `<line>` only when `x1 == x2` or `y1 == y2`. (Isometric axes marked `data-axis="iso"` are exempt.)
2. **Label gap**: Arrow labels (`<= 14 chars`, concise uppercase/mono) sit on an opaque `fill="var(--paper)"` `<rect>` mask with a visible `6–10 px` gap from the stroke—never colliding with the line.
3. **No overlapping paths**: Offset parallel routes by `>= 12 px`. Use a subtle hop arc if two connectors must cross once.
4. **Fan attach points**: Multiple arrows entering one box edge each get a distinct point at `L * k / (N + 1)`, at least `12 px` apart.
5. **No transit behind non-endpoint boxes**: Reroute cleanly around other nodes. Only if geometrically unavoidable, draw dashed (`4,3`) with no arrowhead on the bypassed box.
6. **Mask before later node (ADR-0005)**: Paint order is `background → zones → arrows → label masks → nodes`. A label mask must NOT intersect any node `<rect>` declared later in DOM order (unless fully nested inside that node as an intentional badge).

## 2. Complexity Budgets
| Diagram Kind | Max Budget | Split Rule |
|---|---|---|
| General schematic | 9 nodes, 12 arrows, 2 focal accents, 2 callouts | Split into Overview + Detail |
| Steps / Energy chain | 7 stages, 1 focal stage | Group sub-steps into next lesson |
| Sequence / Protocol | 5 lifelines, 12 messages | Split handshake vs data phase |
| Packet / Timing bar | 8 fields per row, 1 highlighted phase | Stack rows (L2 / L3 / L4 / Payload) |
| State machine | 7 states, 10 transitions | Hide rare recovery in Fault Lab |
| Layer stack | 6 layers, 1 focal layer | Collapse adjacent infra layers |
| Exploded axonometric | 5 parts/levels, 1 focal part | Move detailed assembly to 3D tab |

## 3. Semantic Pattern Routing
| Behavioral Meaning | Semantic Pattern | Best Layout Type |
|---|---|---|
| Energy / request flowing through stages | **Stage chain with diff pills** | `Steps` or `Architecture` |
| Queue saturation / bottleneck | **Fan-in queue / capacity** | `Data flow` |
| Two outcomes diverging at a guard | **Paired evaluation traces** | `Flowchart` |
| Fixed byte or millisecond breakdown | **Proportional header bar** | `Packet structure` |
| State transitions + fault recovery | **Lifecycle phase map** | `State machine` |
| Pulled-apart layers / parts | **Axonometric teardown** | `Exploded axonometric` |
| Before/after topology change | **Structural delta** | `Architecture delta` |

## 4. Motion Contract (ADR-0001 / ADR-0003 / ADR-0019)
- Default state is **complete and static** (`data-motion-mode="none"` or final frame readable without JS).
- `step` mode advances only on explicit user click or keyboard arrow (`← →`).
- `reveal` mode plays **once** on initial load (`<= 8000 ms`) and never loops endlessly.
- Wrap all transitions/animations in `@media (prefers-reduced-motion: no-preference)`.
- Under `prefers-reduced-motion: reduce`, immediately show the final step state with zero travel animation.
