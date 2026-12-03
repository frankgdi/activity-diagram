# UML Activity Diagram Renderer

A dependency-free, browser-based static SVG renderer for the activity-diagram subset of the revised process algebra. Open index.html locally or deploy the root directory with GitHub Pages.

## Usage

1. Choose an example or enter an algebra expression.
2. Supply optional interaction definitions as JSON, e.g. {"i1":"Receive order","i2":{"label":"Send signal","type":"send"}}.
3. Click 產生活動圖 (Render), then 下載 SVG (Download SVG).
4. In Positioned diagram JSON mode, supply a model with width, height, nodes, edges, swimlanes and regions. Example 08 illustrates the contract.

## Architecture

- index.html / style.css: browser UI.
- parser.js: tokenizer, recursive-descent parser, AST-to-graph conversion and simple deterministic rank layout.
- renderer.js: SVG primitives, validation and positioned model rendering.
- main.js: examples, input handling, SVG export.
- tests.js: Node.js smoke tests (node tests.js).

## Algebra subset and assumptions

Supports interaction prefix (. and strict), >>, alt with optional first two guards, par, fork, join with optional condition, loop, ref, raise, parentheses, flat swimlanes/inlane/notinlane and activityFinal. Mixed chain operators require parentheses. Interaction identifiers are Unicode identifiers. Conditions are displayed, never executed.

The working mapping is C and © = continuation, 0 = flow final, ◉ = activity final; confirm these symbol semantics with the instructor before final submission. A top-level C has no explicit final node. Structured par introduces an implicit join when all branches continue; explicit fork can connect to an explicit join. Loop bounds are shown as a constraint, not simulated. ref is a call-behavior symbol, not inlined. A raise is depicted with a stereotype-like label; exception propagation is not simulated.

The current renderer supports action, initial, activity final, flow final, decision, merge, fork, join, object, call, accept, send, central buffer, data store, pins, control/object flows, swimlanes, dashed interruptible regions and illustrative interrupt/exception connections. Positioned JSON provides geometry and advanced symbols independently of the parser. Full interrupt/accept/catch execution semantics, nested or multi-dimensional partitions, formal object-token semantics, exact exception handler notation, and complete notinlane constraint resolution are not implemented. Unsupported syntax is reported rather than silently interpreted. Weak seq and SMD/SD-specific constructs are intentionally excluded.

The basic layout is not a graph optimizer: complex diagrams may need supplied geometry to avoid crossings or label overlaps. No dragging, editing, simulation, ITG expansion or cross-diagram verification.

## Positioned model

Node x/y are center coordinates, w/h dimensions. Edges provide from/to node IDs and points as coordinate pairs, with optional label, labelAt and type (object, interrupt, exception). Swimlanes/regions use top-left x/y plus w/h. Pins specify side and optional offset/label. SVG is self-contained and uses black marks on a white background.

## Review checklist

- Correct UML initial/final, decision/merge and fork/join symbols.
- Guards and join specifications are legible.
- Arrowheads meet boundaries; text is not clipped.
- Swimlane boundaries and names are readable.
- Object nodes and pins use rectangular notation.
- Verify advanced constructs against the instructor's semantics and UML specification.
- Try every included example and export SVG.

## V2 changes

Added preview zoom/fit (export remains at native SVG dimensions), shared word-aware multilingual label wrapping, and initial-node lane inheritance when its immediate successor has an assigned lane. Truly unassigned nodes remain in an Unassigned lane. Added basic static translation of interrupt/accept/catch attribute forms and examples 09–12. These are presentation conventions, not complete UML execution semantics: interrupt/accept events are independent nodes; catch connects matching explicit raises in the region to handler entry; implicit exceptions and event lifetime are not modeled. Automatically derived region bounds can enclose unrelated nodes in complex layouts; use positioned JSON for exact region placement. Existing V1 restrictions on multidimensional partitions, notinlane and object-token semantics remain. 

## V3 changes

Interrupt event nodes align with the protected body; interrupt handler entries are placed below the region, and region membership is retained for geometric checks. Complex overlapping regions may still require supplied coordinates. Interrupt and exception links use continuous zigzag segments instead of an overlaid glyph; labels are offset. Exception handling remains an illustrative raise-to-handler mapping, not a complete UML ExceptionHandler metamodel implementation (protected executable nodes and typed handler input pins still require explicit modeling). Chinese punctuation wrapping has a basic line-start/line-end correction. Added combined decision/fork/join/swimlane example 13 and regression tests. No new runtime dependencies. Multi-dimensional/nested partitions, full event/exception semantics, PNG export and printing remain future work.

## V4 changes

Decision/merge forward edges use distinct boundary ports; the simple router is still not a general obstacle-avoidance engine. Flat notinlane constraints accumulate, reject conflicting explicit assignments, and select a lane only if exactly one declared choice remains. Ambiguous assignments remain unassigned with warnings. Explicit raise-to-handler examples draw an illustrative exception input pin on executable handler actions. This is not full UML exception semantics: a protected structured executable node and typed exception data require richer model metadata. Fit uses viewport bounds; PNG export and print are provided. Added example 14 and regression checks. Nested/multidimensional partitions and object partitions are not implemented in the algebra translator; supplied JSON remains an alternative for manually positioned shapes. Termination mapping is still provisional.

## V5 changes

Named swimlane dimensions and named inlane/notinlane constraints now support one membership per dimension. Nested attribute scopes inherit memberships. The renderer displays occupied intersections as columns with stacked dimension headers; this is a deliberate static presentation convention, not a full UML two-axis or hierarchical partition renderer. The global declaration registry merges repeated declarations of the same dimension. Multiple memberships within one dimension, object-defined partitions, full nested partition boundaries, and full exception metamodel semantics remain unsupported; use explicitly positioned diagram JSON when needed. Examples 15–16 demonstrate named dimensions and exclusions. An interaction definition can specify flow: "object" to mark its outgoing edge in the intermediate model; object tokens are not simulated. 

## V6 changes

Named partition headers are now grouped across adjacent columns sharing the same membership prefix. For example, Warehouse spans its Planning and Delivery subcolumns while independent Planning cells in different roles remain separate. Header geometry is emitted as partitionHeaders and validated by the SVG renderer; column widths account for label length. Reserved object keyword is rejected in inlane/notinlane. This improves the hierarchical presentation of dimension intersections, but is not a general UML nested-partition metamodel or a two-axis grid. Object-defined partitions and complete exception semantics still require explicit modeling. 

## V7 changes

Loop repeat branches are ordered before exit branches when they share a rank. Return edges leave via a clear gap below the source row and use an outside margin instead of passing through neighboring action boxes. Regression tests check the standard loop return edge against unrelated node interiors. This is a targeted improvement, not general obstacle-free graph layout. User browser checks confirmed V6 examples 02, 04, 06, 07, 15 rendered and PNG export worked; example 04 exposed the return-line defect fixed here. Example 08 and remaining advanced notation require separate visual review. 
