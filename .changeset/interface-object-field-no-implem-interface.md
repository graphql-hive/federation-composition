---
"@theguild/federation-composition": patch
---

Report `INTERFACE_FIELD_NO_IMPLEM` when an interface implements another interface but lacks a field that an `@interfaceObject` added to the implemented interface, as Apollo composition does. Previously composition succeeded and produced an invalid supergraph.
