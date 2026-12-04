# Group H — Pretty Activity Diagrams

Build a static web renderer that converts the Activity Diagram subset of Process Algebra into SVG for UML/SysML activity diagrams.

## Assignment requirements

- Draw black marks on a white background using the appropriate UML symbols, precise arrow endpoints, readable text, and clear guard labels.
- Cover control flows, object flows, pins, forks, joins, decisions, merges, activity finals, and flow finals.
- Cover loops, swimlanes, nested partitions, CallBehaviorAction, Accept Event, and Send Signal.
- Cover interruptible regions, exception handlers, central buffers, data stores, and structured activity regions.
- Separate parsing, diagram representation, and SVG rendering. Accept external diagram metadata and coordinates. Keep placement directives out of the Process Algebra syntax.
- Scope the work to static diagrams. Full ITG and operational semantics, advanced automatic layout, interactive editing, animation, simulation, sequence diagrams, and state machine diagrams are outside the assignment scope.

## V7 baseline and open work

The V7 baseline (e155ed8) includes 16 examples, SVG and PNG export, and positioned JSON input. Named partition dimensions and grouped headers cover some partition cases. Object-defined partitions, full nesting and multiple memberships, structured activity regions, notes and annotations, and full exception-handler semantics remain open. Verify central buffer notation visually, agree on a cross-group Diagram JSON interface, and check arrow collisions in complex examples. Confirm the meanings of `0`, `◉`, `C`, `©`, and `activityFinal` with the instructor.

## Validation

Run `node tests.js` for the existing regression suite. Use browser examples to check notation, attachment points, labels, and exports. Passing the regression suite establishes the tested V7 behavior.

[Instructor's assignment](https://chatgpt.com/share/6b068438-4fdc-83ee-a333-55a6054f9b5d)
