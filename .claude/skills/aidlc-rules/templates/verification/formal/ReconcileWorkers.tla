------------------------- MODULE ReconcileWorkers -------------------------
(* Two-step workers: each worker first checks that the payment is free, and
   writes the match in a later step. AtomicSave = TRUE models a database
   UNIQUE(payment_id) constraint that rejects the second insert. *)
EXTENDS Naturals, FiniteSets
CONSTANTS Workers, Payments, Orders, AtomicSave

VARIABLES matched, pc, claim
vars == <<matched, pc, claim>>

PaymentFree(p) == \A o \in Orders : <<p, o>> \notin matched
OrderFree(o)   == \A p \in Payments : <<p, o>> \notin matched

Init == /\ matched = {}
        /\ pc    = [w \in Workers |-> "idle"]
        /\ claim = [w \in Workers |-> <<>>]

\* Step 1: read and check (no write yet)
Check(w, p, o) ==
    /\ pc[w] = "idle"
    /\ PaymentFree(p) /\ OrderFree(o)
    /\ pc'    = [pc EXCEPT ![w] = "checked"]
    /\ claim' = [claim EXCEPT ![w] = <<p, o>>]
    /\ UNCHANGED matched

\* Step 2: write. With AtomicSave the database re-checks at insert time.
Save(w) ==
    /\ pc[w] = "checked"
    /\ LET p == claim[w][1]  o == claim[w][2] IN
         IF AtomicSave /\ ~(PaymentFree(p) /\ OrderFree(o))
         THEN UNCHANGED matched                       \* insert rejected
         ELSE matched' = matched \cup {<<p, o>>}
    /\ pc'    = [pc EXCEPT ![w] = "done"]
    /\ UNCHANGED claim

Next == \E w \in Workers :
          \/ \E p \in Payments, o \in Orders : Check(w, p, o)
          \/ Save(w)

Spec == Init /\ [][Next]_vars

PaymentUnique == \A p \in Payments : Cardinality({o \in Orders : <<p, o>> \in matched}) <= 1
OrderUnique   == \A o \in Orders   : Cardinality({p \in Payments : <<p, o>> \in matched}) <= 1
=============================================================================
