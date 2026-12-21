# The TypeRail Book — PureScript, FP & Functional DDD (Complete 19-Chapter EN Edition)

> Complete synthesis of *Functional Programming Made Easier* (Charles Scalfani, Ch 1–30) and *Domain Modeling Made Functional* (Scott Wlaschin, Ch 1–13). Compiled via `primer-craft` v2.0.

## 4-Act Table of Contents (19/19 Chapters LIVE)

### Act I · Foundations — Domain language, purity, currying & tail recursion
- **Ch 01:** Event Storming & Language (B2 C1–2) — Model past-tense events and separate context dialects before designing tables.
- **Ch 02:** Purity, Memoization & Maybe (B1 C1–2 · B2 C8) — Replace global leaks and partial crashes with sealed pure total functions.
- **Ch 03:** Currying, Pipes & Recursion (B1 C2–5) — Replace mutable loops with pattern matching and O(1) tail recursion.
- **Ch 04:** Pure Pricing Arena (B1 C1–5 · B2 C1–2, 8) — Pass four escalating cases applying every rule from Act I.

### Act II · Types as Laws — Algebraic types, smart constructors & typeclasses
- **Ch 05:** Types as Walls (ADTs) (B1 C3, 8–9 · B2 C4–6) — Combine AND records and OR sum types to seal six illegal states.
- **Ch 06:** Smart Constructors & Aggregates (B1 C3, 6–7 · B2 C5–6) — Guard Value Objects, Entity identity, and Aggregate Root rules.
- **Ch 07:** State Machines via Types (B2 C6–7) — Model legal cart transitions directly in PureScript sum types.
- **Ch 08:** Typeclasses, Semigroup & Folds (B1 C6–11) — Combine data cleanly with laws, Monoid identities, and folds.

### Act III · Error Rails — Functor, Applicative, Monad & Transformers
- **Ch 09:** Workflows as Pipelines & DI (B2 C7, 9) — Inject dependencies using plain partial application.
- **Ch 10:** Functor & Bifunctor (lmap) (B1 C12–15 · B2 C10) — Lift plain functions with map and align error rails with lmap.
- **Ch 11:** Railroad, Applicative & Monads (B1 C12–19 · B2 C7, 10) — Compare Either fail-fast with Applicative V error accumulation.
- **Ch 12:** Monad Transformers (B1 C18–21) — Stack ReaderT and ExceptT over Aff cleanly using lift.
- **Ch 13:** Full PlaceOrder Rail (B1 C12–21 · B2 C10) — Assemble an entire multi-station error-safe workflow.

### Act IV · Production & Evolution — Context maps, DTO gates, Aff, HTTPure & Halogen
- **Ch 14:** Bounded Context Maps & ACL (B2 C3) — Shield domain types from outside schema renames with an ACL.
- **Ch 15:** Onion, DTO & Pure Sandwich (B1 C22–25 · B2 C1–3, 11–12) — Keep JSON decoding and Aff IO at the edges.
- **Ch 16:** Effect, Aff, CQS & CQRS (B1 C22–23 · B2 C12) — Separate sync/async IO and split write events from read views.
- **Ch 17:** HTTPure & Halogen Full-Stack (B1 C26–30) — Carry one pure domain type from backend FFI to Halogen UI.
- **Ch 18:** Evolve With Compiler (B1 C26–30 · B2 C13) — Let compiler errors guide safe business rule changes.
- **Ch 19:** Master Architect Bench (B1 C1–28 · B2 C4–13) — Solve four refactoring cases with Undo and live gauges.

## Ubiquitous Glossary (25 Concepts)
- **Bounded Context:** A subsystem boundary where each domain word keeps one clear meaning and model. *(Metaphor: Think of separate rooms with doors. Order means a cart in Sales and a box in Shipping.)*
- **Domain Event:** An immutable past-tense record stating that a business fact happened. *(Metaphor: Think of a printed receipt. You cannot rewrite yesterday's order after printing it.)*
- **Ubiquitous Language:** Shared vocabulary spoken by domain experts and written straight into code types. *(Metaphor: Think of a single flight checklist shared by pilots, ground crew, and software.)*
- **Pure Function:** A function whose output depends only on its inputs with zero side effects. *(Metaphor: Think of a sealed pipe. Water in gives the same water out with zero hidden leaks.)*
- **Total Function:** A function that returns a valid typed value for every possible input without crashing. *(Metaphor: Think of a vending machine that gives a refund token instead of catching fire.)*
- **Memoization:** Caching a pure function's output by input so repeated calls skip recomputation. *(Metaphor: Think of writing a solved math answer on a sticky note for instant reuse.)*
- **Currying:** Turning a multi-argument function into a chain of one-argument functions. *(Metaphor: Think of locking one dial on a coffee brewer to reuse that exact strength.)*
- **Pattern Matching:** Inspecting a value's exact shape so the compiler checks every branch. *(Metaphor: Think of a coin sorter where each slot catches one exact coin size.)*
- **Tail Recursion:** Calling itself as the final action so the runtime reuses one stack frame. *(Metaphor: Think of passing a running tally sheet down a line instead of stacking sticky notes.)*
- **Algebraic Data Type:** Composing Product (AND) records and Sum (OR) choices to seal illegal states out. *(Metaphor: Think of molded puzzle blocks that physically refuse invalid fits.)*
- **Smart Constructor:** A gated factory function that hides the raw constructor and returns Maybe or Either. *(Metaphor: Think of a ticket booth that stamps only valid passes.)*
- **Value Object vs Entity:** Value Objects compare all fields; Entities compare identity ID across edits. *(Metaphor: Two identical ten-dollar bills match by value; two passports match by ID.)*
- **Aggregate Root:** The single entry point enforcing consistency rules across grouped domain records. *(Metaphor: Think of a warehouse manager signing off on every box change.)*
- **State Machine:** Modeling each lifecycle stage as a distinct type so illegal transitions fail compilation. *(Metaphor: Think of subway turnstiles that open only after tapping a paid ticket.)*
- **Typeclass:** A contract of operations and laws that many types can implement explicitly. *(Metaphor: Think of a wall socket standard that fits any safe certified plug.)*
- **Semigroup & Monoid:** Semigroup merges values associatively via <>; Monoid adds an empty identity value mempty. *(Metaphor: Think of Lego bricks that snap in any grouping, plus an empty baseplate.)*
- **Foldable:** Reducing any container of items down to one summary value step by step. *(Metaphor: Think of folding a strip of receipts into one single grand total.)*
- **Partial Application DI:** Passing helper services first so workflows become clean single-input pipeline steps. *(Metaphor: Think of bolting tools onto a workbench before the assembly line starts.)*
- **Functor & Bifunctor:** Functor maps inside the value channel; Bifunctor maps error and value channels separately. *(Metaphor: Think of painting an item inside a sealed box without opening its outer rules.)*
- **Railroad Track:** Sending valid values on the top track and errors safely along the bottom track. *(Metaphor: Think of parallel train rails where one switch sends faults cleanly to the depot.)*
- **Monad Transformer:** Stacking config (ReaderT), errors (ExceptT), and async IO (Aff) into one flat flow. *(Metaphor: Think of stacked filter trays where one lift moves work down cleanly.)*
- **Anti-Corruption Layer:** An adapter at the service edge translating legacy shapes into clean domain types. *(Metaphor: Think of a travel power adapter shielding your laptop from foreign sockets.)*
- **Pure Sandwich:** Reading via Aff on top, computing purely inside, and saving via Aff below. *(Metaphor: Think of two slices of bread keeping the pure filling clean from outside mess.)*
- **CQS, CQRS & Aff:** Splitting write commands from read views while running async tasks safely in Aff. *(Metaphor: Think of separate kitchen ticket rails and pickup display boards.)*
- **Shared Types Full-Stack:** Sharing one PureScript domain module between HTTPure backend and Halogen frontend. *(Metaphor: Think of one blueprint used by both the factory and the assembly team.)*

---

## Chapter 01: Event Storming & Ubiquitous Language
*Novice · Act I · Book 2: Ch 1–2 (Introducing DDD, Event Storming, Bounded Contexts) · Deep-link: `#ch01`*

> **Physical Metaphor:** Think of separate rooms with clear doors. The word Order means a cart in Sales and a box in Shipping.

### Why start with events, not SQL tables?
Database-first design mixes Sales, Shipping, and Billing into one wide table. Teams argue over vague columns like status and paid_flag.

### Three words every team shares
Event Storming maps each Command into past-tense Domain Events inside one Bounded Context. Your PureScript types mirror those exact words.

### Before: Coupled SQL table
```purescript
-- Anti-pattern: Database-Driven Design (18 coupled columns)
CREATE TABLE orders (
  id INT, email TEXT, is_verified INT,
  weight_kg FLOAT, shipping_label TEXT, -- Shipping mixed in!
  invoice_pdf BLOB, paid_flag INT,      -- Billing mixed in!
  status TEXT                           -- Ambiguous jargon!
);
-- Result: 3 jargon collisions, 18 coupled columns
```

### After: Event Storming + Contexts
```purescript
-- Dialect: Order-Taking Context (Book 2 Ch 1-2)
data OrderTakingCommand = PlaceOrder UnvalidatedOrder
data OrderTakingEvent
  = OrderPlaced ValidatedOrder
  | OrderAcknowledged OrderId Email
  | BillableOrderPlaced OrderId AmountToBill
```

### 30-Second Mini-Check
Which name is a valid Domain Event?
- [ ] UpdateOrderTable
- **[✓]** OrderPlaced
- [ ] OrderStatusFlag
> *Domain Events use past tense to record a business fact that already happened.*

---

## Chapter 02: Purity, Memoization & Maybe
*Novice · Act I · Book 1: Ch 1–2 (Purity, Memoization) · Book 2: Ch 8 (Total Functions) · Deep-link: `#ch02`*

> **Physical Metaphor:** Think of a sealed pipe. Water in produces predictable output with zero hidden global leaks.

### Why discipline creates freedom
Hidden global state breaks testing and caching. A pure function reads only arguments and returns only values.

### Memoization and total outputs
Call a pure function twice with 120 and the runtime reuses the cached result safely. Maybe replaces divide-by-zero crashes with Nothing.

### Before: Impure crash on 0
```purescript
-- Impure / partial JS-style logic (breaks memoization!)
var globalTax = 0.10 // hidden input
var auditLog = []          // hidden mutation
function priceItem(raw) {
  let n = parseFloat(raw)  // NaN on "0"
  if (n === 0) throw Error("Divide by zero")
  auditLog.push(n)         // side effect on call 2x
  return n * (1 + globalTax)
}
// Output: Runtime Crash (÷ 0)
```

### After: Pure Maybe + Memo hit
```purescript
-- Curried partial application (B1 Ch 2 + B2 Ch 8)
applyTax :: Number -> Number -> Number
applyTax rate price = price * (1.0 + rate)
addVat = applyTax 0.10  -- locked rate: 10%

-- Total function + safe memoization (Cache Hit (0 ms))
safeUnit :: Number -> Maybe Number
safeUnit n = if n > 0.0 then Just (addVat n) else Nothing
-- Call 2x with "120": Just 132.00 USD
```

### 30-Second Mini-Check
When is memoization safe to enable?
- [ ] When the function mutates a global log
- **[✓]** When the function is pure with zero side effects
- [ ] When the function throws on zero
> *Only pure functions guarantee the same output for the same input every time.*

---

## Chapter 03: Currying, Pipes & Tail Recursion
*Novice · Act I · Book 1: Ch 1.2.2, Ch 2–5 (Composition, Currying, Pattern Matching, Lists) · Deep-link: `#ch03`*

> **Physical Metaphor:** Think of passing one tally sheet down a line. You add each number and hand the sheet onward.

### No mutable variables, no classic loops
PureScript has no mutable i++ loop counter. Instead, you match a List as either Nil or Cons x xs.

### Why tail recursion stays fast
When the recursive call is the last expression, the compiler turns it into a flat loop with O(1) stack space.

### Before: Mutable loop
```purescript
-- Imperative loop (mutates i and total in place!)
let total = 0;
for (let i = 0; i < items.length; i++) {
  total += items[i]; // mutation #3 (i=2, total=30)
}
// Harder to reason about shared state or parallelize.
```

### After: Tail recursion O(1)
```purescript
-- Tail-recursive List sum (B1 Ch 1.2.2 + Ch 3.2.4, 0 mutations)
sumPrices :: List Int -> Int
sumPrices = go 0
  where
  go acc Nil         = acc              <-- MATCHED! (60)
  go acc (Cons x xs) = go (acc + x) xs  

-- Forward composition (>>>): readable left-to-right
formatTotal = sumPrices >>> addTax >>> showUsd
```

### 30-Second Mini-Check
Which pattern ends recursion safely on a List?
- [ ] i++ < arr.length
- **[✓]** Nil -> acc
- [ ] throw EmptyError
> *Matching Nil returns the accumulated total and guarantees termination.*

---

## Chapter 04: Pure Pricing Arena
*Act I Boss · Act I · Act I Synthesis: Book 1 Ch 1–5 + Book 2 Ch 1–2, 8 · Deep-link: `#ch04`*

> **Physical Metaphor:** Think of a four-stage flight check before launching Act II types.

### Play to prove mastery
Each case starts broken. Use Undo (Ctrl+Z) or Hint 1–3 anytime and aim for three stars.

### Before: Act I failing
```purescript
-- dbFirst, impure, partial, forLoop
```

### After: Act I 100% pass
```purescript
-- eventStorm, pure, total, tailRec
```

### 30-Second Mini-Check
What combination achieves 100% across all four Act I gauges?
- [ ] DB-first, Impure, Partial, for-loop
- **[✓]** Event Storming, Pure, Total + Curried, TailRec
- [ ] Event Storming, Impure, Total, for-loop
> *Act I unites clear domain events with pure, total, curried, immutable code.*

---

## Chapter 05: Types as Walls
*Beginner · Act II · Book 1: Ch 3, 6–9 (ADTs, Abstract Algebra) · Book 2: Ch 4–6 (Types, Integrity) · Deep-link: `#ch05`*

> **Physical Metaphor:** Think of molded puzzle blocks that physically refuse invalid combinations.

### Count states like algebra
Product records multiply field choices (AND). Sum types add mutually exclusive choices (OR).

### Fewer illegal states mean fewer tests
Each type wall removes invalid combinations forever. Your unit test count drops from 14 down to 2.

### Before: 6 illegal states
```purescript
-- B1 Ch 3, 8-9 + B2 Ch 4-6: Make Illegal States Unrepresentable
type WidgetCode = String  -- WARNING: swappable with OrderId!
type OrderQty   = Int     -- WARNING: allows -5 or 0!

type CustomerEmail = { email :: String, isVerified :: Boolean, token :: Maybe String }

type ShoppingCart = { items :: Array CartItem, isPaid :: Boolean }
```

### After: 0 illegal states
```purescript
-- B1 Ch 3, 8-9 + B2 Ch 4-6: Make Illegal States Unrepresentable
newtype WidgetCode = WidgetCode String
newtype OrderQty   = OrderQty Int

data CustomerEmail
  = Unverified EmailAddress
  | Verified VerifiedEmail

data ShoppingCart
  = Empty
  | Active (NonEmptyArray CartItem)
  | Paid PaidCart
```

### 30-Second Mini-Check
Which type blocks a Verified email without a token?
- [ ] Record with boolean isVerified
- **[✓]** data Email = Unverified Raw | Verified Checked
- [ ] String comment
> *A Sum Type forces Verified to carry only verified data.*

---

## Chapter 06: Smart Constructors & Aggregates
*Beginner · Act II · Book 1: Ch 3, 6–7 (newtype, Eq/Ord) · Book 2: Ch 5–6 (Value Objects, Entities, Aggregates) · Deep-link: `#ch06`*

> **Physical Metaphor:** Think of a ticket booth stamping only valid passes, plus one manager signing every order edit.

### Prove rules once at the door
Export the type name without its raw constructor. Every caller must pass through mkWidgetCode and handle Either.

### Equality tells two kinds apart
Value Objects match when all fields match. Entities keep the same identity even after an address update.

### Before: Bad code, root bypassed
```purescript
-- Ch 06: Smart Constructor & Aggregate (B1 Ch 3, 6-7 + B2 Ch 5-6)
newtype WidgetCode = WidgetCode String -- raw ctor HIDDEN!
mkWidgetCode :: String -> Either Err WidgetCode
mkWidgetCode s = if matches "^W[0-9]{4}$" s
  then Right (WidgetCode s) else Left InvalidCode
-- mkWidgetCode "G12" == Left "Must match W#### (4 digits)"

derive newtype instance Eq Address -- Value Object structural eq
-- WARNING: Direct line push bypasses Order max-total rule!
```

### After: Smart Ctor + Entity ID
```purescript
-- Ch 06: Smart Constructor & Aggregate (B1 Ch 3, 6-7 + B2 Ch 5-6)
newtype WidgetCode = WidgetCode String -- raw ctor HIDDEN!
mkWidgetCode :: String -> Either Err WidgetCode
mkWidgetCode s = if matches "^W[0-9]{4}$" s
  then Right (WidgetCode s) else Left InvalidCode
-- mkWidgetCode "W1234" == Right (WidgetCode "W1234")

instance Eq Customer where eq a b = a.id == b.id -- Entity identity
addOrderLine :: Line -> Order -> Either LimitErr Order -- Root guards total!
```

### 30-Second Mini-Check
Why hide the raw constructor of WidgetCode?
- [ ] To make code files longer
- **[✓]** So callers can build only checked WidgetCode values
- [ ] To disable type checking
> *Hiding the constructor forces every value through the smart constructor gate.*

---

## Chapter 07: State Machines via Types
*Intermediate · Act II · Book 2: Ch 6–7 (State Machines, Modeling Workflows) · Deep-link: `#ch07`*

> **Physical Metaphor:** Think of a subway turnstile that unlocks only after you tap a valid ticket.

### Functions accept only legal source states
payCart accepts ActiveCart, never EmptyCart or PaidCart. Double payment becomes impossible at compile time.

### Before: Boolean flags allow bad pay
```purescript
-- Untyped boolean flags (allows illegal transitions!)
type Cart = { items :: Array Item, isPaid :: Boolean }
-- Current: empty (items: 0)
-- WARNING: payCart accepts EmptyCart or double-pays PaidCart!
```

### After: Typed FSM blocks bad pay
```purescript
-- Ch 07: Typed Cart State Machine (B2 Ch 6-7)
data Cart
  = EmptyCart
  | ActiveCart (NonEmptyArray CartItem)
  | PaidCart PaidReceipt

payCart :: ActiveCart -> Payment -> PaidCart
-- Current: empty (items: 0)
-- COMPILER BLOCKED: cannot run that action in empty!
```

### 30-Second Mini-Check
Which input type should payCart accept?
- [ ] Cart (any state)
- **[✓]** ActiveCart
- [ ] PaidCart
> *Accepting only ActiveCart guarantees items exist and payment has not happened yet.*

---

## Chapter 08: Typeclasses, Semigroup & Folds
*Intermediate · Act II · Book 1: Ch 6–11 (Typeclasses, Abstract Algebra, Folds) · Deep-link: `#ch08`*

> **Physical Metaphor:** Think of Lego bricks that snap together in any grouping, plus a flat empty baseplate.

### Grouping never changes the answer
Semigroup obeys (a <> b) <> c == a <> (b <> c). That law lets teams split huge totals across parallel workers safely.

### Fold collapses any list into one result
foldl starts from mempty on the left; foldr nests from the right. Both turn [10, 20, 30] into 60.

### Monoid: Associativity law
```purescript
-- Ch 08: Semigroup & Monoid (B1 Ch 8-9)
-- Domain: sum | op: (+) | mempty: 0
leftAssoc  = (10 + 20) + 30  -- 60
rightAssoc = 10 + (20 + 30)  -- 60
-- Associativity law holds: true
-- Identity: x <> mempty == x
```

### Foldable: Right fold to 60
```purescript
-- Ch 08: Foldable over List (B1 Ch 10-11)
prices :: List Int
prices = 10 : 20 : 30 : Nil
total = foldr (+) 0 prices  -- (10 + (20 + (30 + 0))) = 60
count = foldl (\n _ -> n + 1) 0 prices  -- 3
```

### 30-Second Mini-Check
What does Monoid add on top of Semigroup?
- [ ] Mutable loops
- **[✓]** An empty identity value called mempty
- [ ] Database access
> *mempty leaves any value unchanged when combined via <>.*

---

## Chapter 09: Workflows as Pipelines & DI
*Intermediate · Act III · Book 2: Ch 7, 9 (Pipelines, Composing with Partial Application) · Deep-link: `#ch09`*

> **Physical Metaphor:** Think of bolting tools onto a workbench before turning on the conveyor belt.

### No giant DI container required
Pass checkCode and checkAddr first in validateOrder. What remains is a crisp single-argument pipeline function.

### Before: OOP Container (3 mocks)
```purescript
-- OOP Container Anti-pattern: hidden constructor wiring
class PlaceOrderService {
  constructor(db, http, logger) { /* 3 stateful mocks needed! */ }
  execute(raw) { /* hidden calls inside method body */ }
}
```

### After: Partial App DI (0 mocks)
```purescript
-- Ch 09: Dependency Injection via Partial Application (B2 Ch 9)
validateOrder :: CheckCode -> CheckAddr -> RawOrder -> ValidOrder
validate = validateOrder prodCheckCode prodCheckAddr
price    = priceOrder    prodGetPrice

-- Pipeline ready! Each step takes only 1 Order argument.
```

### 30-Second Mini-Check
How does Functional DDD replace a DI container?
- [ ] Global singletons
- **[✓]** Partial application passing functions first
- [ ] Nested try/catch blocks
> *Functions as parameters let you bake real or fake helpers without frameworks.*

---

## Chapter 10: Functor & Bifunctor (lmap)
*Intermediate · Act III · Book 1: Ch 12–15 (Functors, Bifunctors, Laws) · Book 2: Ch 10 (Errors) · Deep-link: `#ch10`*

> **Physical Metaphor:** Think of repainting the item inside a sealed box while keeping the outer box label intact.

### Two channels inside Either
map edits only the Right value channel. lmap edits only the Left error channel so stages share one error type.

### Functor: map (+10) on Right
```purescript
-- Ch 10: Functor & Bifunctor (B1 Ch 12-15 + B2 Ch 10)
-- Box: Either String | Op: map
result = map (\n -> n + 10) (Right 100)  -- Right 110
-- Value channel mapped
```

### Bifunctor: lmap on Left
```purescript
-- Ch 10: Functor & Bifunctor (B1 Ch 12-15 + B2 Ch 10)
-- Box: Either String | Op: lmap
result = lmap ValErr (Left "bad")      -- Left (ValErr "bad")
-- Left channel updated
```

### 30-Second Mini-Check
What does lmap change on Either String Int?
- [ ] Only the Right Int value
- **[✓]** Only the Left String error channel
- [ ] Nothing
> *Bifunctor lmap transforms the left error slot and preserves Right values.*

---

## Chapter 11: Railroad & Monads
*Intermediate · Act III · Book 1: Ch 12–19 (Functors, Applicatives, Monads) · Book 2: Ch 7, 10 (Errors) · Deep-link: `#ch11`*

> **Physical Metaphor:** Think of parallel train tracks. Valid orders stay on green; faults switch cleanly to crimson.

### Choose Either vs Applicative V
Use Monadic Either (do / >>=) when step two needs step one's result. Use Applicative V (ado / <*>) to collect independent form errors.

### Before: Either reports 1/2
```purescript
-- Monadic Either (B1 Ch 18-19 + B2 Ch 10)
placeOrder :: UnvalidatedOrder -> Either PlaceOrderError (Array Event)
placeOrder raw = do
  valid  <- lmap ValidationErr (validateOrder raw) -- SHORT-CIRCUIT!
  priced <- lmap PricingErr    (priceOrder valid)
  let ack = acknowledgeOrder priced
  pure (createEvents priced ack)
-- Result: Left BadWidgetCode
```

### After: Applicative V 2/2
```purescript
-- Applicative Validation (B1 Ch 16-17 + B2 Ch 10)
validateOrder :: UnvalidatedOrder -> V (NonEmptyArray Err) ValidatedOrder
validateOrder raw = ado
  code <- checkWidget raw.code     -- FAIL: BadWidgetCode
  addr <- checkAddress raw.address -- FAIL: InvalidAddress
  in { code, addr }
-- Result: Invalid [BadWidgetCode, InvalidAddress]
```

### 30-Second Mini-Check
Why does lmap matter on a two-track pipeline?
- [ ] It deletes errors silently
- **[✓]** It aligns different error types onto one track
- [ ] It speeds up CSS
> *lmap wraps each stage's error into one shared PlaceOrderError sum type.*

---

## Chapter 12: Monad Transformers
*Advanced · Act III · Book 1: Ch 18–21 (Monad Stacks, Monad Transformers) · Deep-link: `#ch12`*

> **Physical Metaphor:** Think of stacked filter trays where one lift passes async work straight through.

### Flatten the callback pyramid
Combining config, errors, and Aff manually nests three callbacks deep. ReaderT Config (ExceptT Err Aff) keeps code depth at one.

### Before: 3-level pyramid
```purescript
-- Pyramid Anti-pattern: nested case/callback indentation (3 levels)
runStep cfg = loadRow cfg \row ->
  case validate row of
    Left err -> pure (Left err)
    Right ok -> case price ok of ... -- deeply nested!
```

### After: Flat AppM stack
```purescript
-- Ch 12: Flat Monad Transformer Stack (B1 Ch 20-21)
type AppM a = ReaderT Config (ExceptT Err (Aff)) a
runStep :: AppM OrderId
runStep = do
  cfg <- ask              -- read Config without passing args
  row <- liftAff loadRow  -- 1 lift from Aff
  when bad (throwError InvalidOrder)
  pure row.id
```

### 30-Second Mini-Check
Which transformer supplies read-only config without manual parameters?
- [ ] ExceptT
- **[✓]** ReaderT
- [ ] List
> *ReaderT carries environment config so any step reads it with ask.*

---

## Chapter 13: Full PlaceOrder Rail Arena
*Act III Boss · Act III · Act III Synthesis: Book 1 Ch 12–21 + Book 2 Ch 7, 9–10 · Deep-link: `#ch13`*

> **Physical Metaphor:** Think of switching four railway junctions so an entire multi-stage freight train runs clean.

### Four junctions for Act III mastery
Each case tests one Act III pattern. Use Undo (Ctrl+Z) or Hint 1–3 anytime and aim for three stars.

### Before: Act III failing
```purescript
-- container, raw, no lmap, pyramid
```

### After: Act III 100% pass
```purescript
-- partial, lmap, V+traverse, AppM
```

### 30-Second Mini-Check
Which function flips Array (Either e a) into Either e (Array a)?
- **[✓]** traverse / sequence
- [ ] lmap
- [ ] mempty
> *Traversable sequence and traverse invert the outer list and inner effect.*

---

## Chapter 14: Bounded Context Maps & ACL
*Advanced · Act IV · Book 2: Ch 3 (Context Maps, Anti-Corruption Layer) · Deep-link: `#ch14`*

> **Physical Metaphor:** Think of a travel power adapter shielding your laptop from foreign wall sockets.

### Stop outside churn at the border
When a legacy API renames zip to zip_code_v2, Shared Kernel breaks nine files. An ACL adapter isolates the edit to one line.

### Before: Shared Kernel breaks 9 files
```purescript
-- Shared Kernel Anti-pattern (tight cross-team coupling)
-- Legacy renamed zip -> zip_code_v2
-- Broken domain files across 3 teams: 9!
```

### After: ACL shields core (0 broken)
```purescript
-- Ch 14: Anti-Corruption Layer (B2 Ch 3)
fromLegacy dto = mkAddr dto.zip_code_v2  -- ONLY ACL updated!
-- Order-Taking core files broken: 0
```

### 30-Second Mini-Check
Where should an external API field rename be handled?
- [ ] Inside every domain module
- **[✓]** Inside the Anti-Corruption Layer adapter
- [ ] Inside CSS layout
> *The ACL translates external shapes once so domain types stay clean.*

---

## Chapter 15: Onion & Pure Sandwich
*Advanced · Act IV · Book 1: Ch 22–25 (Effect, Aff, Argonaut JSON) · Book 2: Ch 1–3, 11–12 (Onion, DTOs, Edges) · Deep-link: `#ch15`*

> **Physical Metaphor:** Think of a sandwich: Aff bread handles I/O on top and bottom; pure rules sit clean inside.

### Never trust raw JSON inside the core
Argonaut decodes untrusted payloads at the outer wall. Bad inputs bounce back before touching domain logic.

### Before: Tangled IO (4 mocks)
```purescript
-- Tangled I/O (DB & HTTP inside domain logic)
processOrder :: Json -> Aff Unit
processOrder raw = do
  price <- fetchDbPrice raw    -- DB coupled inside workflow
  sendEmailNow raw.email       -- Side effect mid-calculation
  writeInvoiceNow price        -- Needs 4 mocks to unit test!
```

### After: Pure Sandwich (0 mocks)
```purescript
-- Pure I/O Sandwich (B1 Ch 22-25 + B2 Ch 3, 11-12)
handleOrder :: Json -> Aff (Either OrderError (Array Event))
handleOrder rawJson = case decodeJson rawJson of
  Left err -> pure (Left (DtoError err))  -- passed
  Right dto -> do
    catalog <- loadCatalogDb dto.codes    -- 1. Aff Read
    let result = decideOrder catalog dto  -- 2. Pure Core (0 mocks!)
    saveAndPublish result                 -- 3. Aff Write
    pure result
```

### 30-Second Mini-Check
How many mocks does decideOrder need in a Pure Sandwich?
- **[✓]** 0 mocks
- [ ] 4 mocks
- [ ] 12 mocks
> *Pure decision logic accepts loaded data and returns events with zero DB calls.*

---

## Chapter 16: Effect, Aff, CQS & CQRS
*Advanced · Act IV · Book 1: Ch 22–23 (Effect & Aff) · Book 2: Ch 12 (Persistence, CQS/CQRS) · Deep-link: `#ch16`*

> **Physical Metaphor:** Think of separate kitchen ticket rails and pickup display boards running in parallel.

### Queries answer; commands change state
CQRS writes immutable OrderPlaced events and projects fast read views separately, dropping lock contention to zero.

### Before: Sync Effect + CRUD lock
```purescript
-- Ch 16: Effect (sync main thread) + CRUD (B1 Ch 22-23 + B2 Ch 12)
runAll = do p <- syncPrice; a <- syncAddr          -- 480 ms
updateRow :: OrderRow -> Aff OrderRow  -- Shared table lock (180 ms!)
```

### After: Parallel Aff + CQRS (0 ms)
```purescript
-- Ch 16: Aff (async fiber, non-blocking) + CQRS (B1 Ch 22-23 + B2 Ch 12)
runAll = parSequence [ loadPrice ids, loadAddr id ] -- 120 ms
saveOrder :: OrderPlaced -> Aff Unit   -- Write Event Stream
getSummary :: OrderId -> Aff Summary   -- Read Projection (0 ms lock)
```

### 30-Second Mini-Check
What is the main win of separating CQRS read views from write events?
- **[✓]** Zero read-write lock contention and clearer models
- [ ] Replacing types with JSON strings
- [ ] Removing error handling
> *Separate read projections stay fast and avoid mutating shared write tables.*

---

## Chapter 17: HTTPure & Halogen Full-Stack
*Master · Act IV · Book 1: Ch 26–30 (FFI, HTTPure Backend, Halogen Frontend) · Deep-link: `#ch17`*

> **Physical Metaphor:** Think of one master blueprint shared by both the factory line and the store team.

### Zero silent API drift between server and UI
Rename a field in Shared.Order.purs and the compiler flags both HTTPure and Halogen together before deploy.

### Before: Unsafe FFI crash risk
```purescript
-- Ch 17: Full-Stack Shared Types (B1 Ch 26-30)
foreign import unsafePort :: Foreign -> Int  -- CRASH RISK!
import Shared.Order (OrderPlaced) -- HTTPure & Halogen stay synced
```

### After: Safe FFI + 0 silent drift
```purescript
-- Ch 17: Full-Stack Shared Types (B1 Ch 26-30)
parsePort :: Foreign -> Either Err Int  -- Safe decoder gate
-- Renamed orderTotal -> grandTotal in Shared.Order.purs
-- Compiler flags 2 exact places: HTTPure + Halogen (0 silent drift!)
```

### 30-Second Mini-Check
What happens when you rename a field in Shared.Order.purs?
- [ ] Frontend breaks silently in production
- **[✓]** Compiler flags both HTTPure and Halogen before deploy
- [ ] Nothing compiles ever again
> *One shared type definition eliminates silent contract drift.*

---

## Chapter 18: Evolve With Compiler
*Master · Act IV · Book 1: Ch 26–30 (FFI, HTTPure, Halogen) · Book 2: Ch 13 (Evolving a Design) · Deep-link: `#ch18`*

> **Physical Metaphor:** Think of compiler errors as a friendly checklist painted straight onto affected stations.

### Change types first, then follow red squiggles
When you add Shipping or VIP Sum Types, PureScript refuses to compile until every branch handles the new rule.

### Before: Baseline workflow
```purescript
-- B2 Ch 13 + B1 Ch 26-30: Compiler-Guided Evolution
-- Changes: 0 | Silent runtime bugs: 0
-- CustomerStatus: unchanged
-- OrderLine: no promo code
-- Shipping: flat
-- apiHandler = placeOrderWorkflow
```

### After: 4 changes, 0 silent bugs
```purescript
-- B2 Ch 13 + B1 Ch 26-30: Compiler-Guided Evolution
-- Changes: 4 | Silent runtime bugs: 0
data CustomerStatus = Normal | Vip CustomerId
type OrderLine = { code :: WidgetCode, promo :: Maybe PromoCode }
type PricedOrderWithShipping = { base :: PricedOrder, shipping :: Price }
apiHandler = onlyDuringBusinessHours placeOrderWorkflow
```

### 30-Second Mini-Check
Where does a business-hours check belong?
- [ ] Inside every math helper
- **[✓]** As a wrapper at the HTTPure outer edge
- [ ] Inside CSS styles
> *Wrapping at the edge keeps core pricing untouched and reusable.*

---

## Chapter 19: Architect's Bench
*Play Arena · Act IV · Synthesizes Book 1 (Ch 1–28) + Book 2 (Ch 4–13) · Deep-link: `#ch19`*

> **Physical Metaphor:** Think of the final flight simulator combining every skill from Chapters 01 through 18.

### Fix four real production defects
Watch all four integrity bars respond live as you patch crashes, illegal states, error tracks, and boundary walls.

### Before: Case 4 open
```purescript
-- dtoGate: false, ioSandwich: false, vipType: false
```

### After: Capstone 100% sealed
```purescript
-- dtoGate: true, ioSandwich: true, vipType: true
```

### 30-Second Mini-Check
Which practice prevents silent bugs when rules change?
- [ ] Booleans everywhere
- **[✓]** Explicit ADTs, total functions, and pure edges
- [ ] Skipping type signatures
> *Explicit types turn hidden regressions into instant compiler guidance.*
