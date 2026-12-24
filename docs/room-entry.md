# Playing with friends

Select English or Português on the landing page. Choose a nickname and create
a private room. Copy the invitation from the room and share it privately.
A friend opens it, chooses their own language and nickname, then joins.
No account is needed. A name does not reserve or recover a seat.

Keep the room page bookmarked in the same browser profile. The room address
contains only the room ID. Access also requires the guest cookie. Clearing
cookies loses access. The invitation fragment disappears as soon as the page
opens. If you reload before joining, reopen the original invitation.

The host can revoke an invitation or replace it after confirmation. Existing
members keep their seats. Only the original creation or replacement displays
the full link. After a refresh create a new link if another friend needs it.

## Verifying access

Follow the [service setup](setup.md) and [room access](room-access.md)
instructions with a disposable database. Run `npm run browser` to exercise
separate host and guest contexts, language selection, roster updates,
revocation, cookie loss and rejected re-entry.
