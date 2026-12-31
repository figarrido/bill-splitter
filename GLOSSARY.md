# Splitner

Splits one shared bill from an outing (a bar, a restaurant) item by item, so each participant pays for what they actually had.

## Bills and items

**Bill**:
One receipt from one outing, split among the participants who were there. A bill stands alone; balances are never carried between bills.
_Avoid_: Expense, check, tab, event

**Item**:
One line of a bill: a name, a unit price and a quantity.
_Avoid_: Line, product, order

**Units**:
How much of an item one participant had, relative to the others who had it; the item's cost is split in proportion to units. One unit each unless stated.
_Avoid_: Weight, portion, ratio

**Subtotal**:
The sum of every item's unit price times its quantity, before discounts and tip.
_Avoid_: Net, base

**Item discount**:
A reduction on one item, as a percentage or a fixed amount.
_Avoid_: Promo, coupon

**Bill discount**:
A reduction on the whole bill, as a fixed amount or a percentage with an optional cap; spread across participants in proportion to what each had.
_Avoid_: Promo, coupon, general discount

**Tip**:
A percentage of the subtotal, taken before any discount, added on top of the bill.
_Avoid_: Service, propina (in code)

## People and money

**Participant**:
Someone who was at the outing and had at least part of the bill. Participants belong to one bill and are known only by name.
_Avoid_: Person, member, guest, user, friend

**Organizer**:
Whoever created the bill; the only one who can change it.
_Avoid_: Owner, admin, creator, host

**Payer**:
The participant who paid the venue for the whole bill; every other participant owes their share to the payer, who takes the pesos that rounding the shares leaves. Usually, but not necessarily, the organizer.
_Avoid_: Host, lender, creditor

**Transfer details**:
What a bank asks for to transfer money to the payer: name, RUT, bank, account type, account number and email, each one optional.
_Avoid_: Bank details, account data, payment info

**Payment link**:
An https address of the payer's where a participant can pay them back, such as Fintoc's. Optional.
_Avoid_: Checkout, payment URL

**Share**:
The amount one participant owes the payer for a bill: their part of each item they had, less their part of discounts, plus their part of the tip.
_Avoid_: Balance, debt, portion

**Pending amount**:
What unassigned items cost, less their part of the bill discount, plus their part of the tip. It is in nobody's share: the shares plus the pending amount are the bill's total.
_Avoid_: Remainder, missing amount, balance

**Settled**:
A participant whose share has been marked as paid back to the payer.
_Avoid_: Paid, closed, cleared

**View link**:
The bill's read-only address, sent to participants; it shows every share and how to pay the payer.
_Avoid_: Share link, public link, summary link
