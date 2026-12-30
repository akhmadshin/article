# You might not need detail requests

A card click usually does two things. It opens the record, and it asks the server for the document the page will show. The list already returned a row for that id. On a bounded list, that second request is often spare.

Send the whole record in the listing response and store it. The click finds the id and draws the page. A live update writes the same record, so the card and the page stay current together. The card can show what the page shows, because the list already paid for it.

## What the detail request is doing

The usual listing returns a short row: a title, a status, a date. The rest of the record lives on a detail endpoint, and the click waits for it. The row stays thin so the list stays fast, which is why the card cannot carry the fields the page needs. A live update can change the row. The open page is a second copy, and it moves only when its own request runs.

That split made sense when a list was a table of labels and the page was a different document. It is a weaker fit when the card and the page show the same record, and the list is short enough to carry it.

## Two ways to open a card

**With a detail request.** The click loads the record. The page waits. Live updates patch the card and leave the open page to fetch again.

**Without one.** The listing response includes every field an ordinary visit to the page shows. The client stores it, one record per id. The click finds the id and draws the record. A live update replaces that stored record, so the card and the page move together.

|                   | Detail request                                | Whole record in the list                                      |
| ----------------- | --------------------------------------------- | ------------------------------------------------------------- |
| Card click        | Wait for the record                           | Draw the stored record                                        |
| Live update       | The card changes; the open page fetches again | One stored record changes; the card and the page both show it |
| The card          | Title, status, date                           | The same fields the page shows                                |
| Requests on click | One                                           | None                                                          |

```text
open(id):
  record = store[id]
  if record exists:
    show record
    return
  show "not on this device yet"

on listing(page):
  replace store with page

on live update(record):
  store[record.id] = record
```

An id that has never arrived in a listing, and has never arrived as a live update, has nothing to render. A new record reaches the device as a whole record, in the same shape as a card. The page does not go and fetch it.

The list pays once. A detail request charges that cost again on every click.

## Live updates have nothing left to fetch

The live channel and the listing write one store. While the connection is up, updates fill the gap between listing responses, on the card and on the page that card opened. After a disconnect, the next listing response replaces the stored records, and the live channel continues from there.

Offline, the device reads the store and does not dial. A card this device has already received opens again, because its bytes never left the device. A live update that arrived before the drop is already part of that copy. The missing network removes the listing refresh. It does not reveal a hidden detail request, because the click never had one.

## The card can match the page

A detail request is also what keeps the card thin. Comments, people, related records, file names, and permissions wait behind it, so the card stays a summary of the page.

When the listing already carries those fields, the card and the page are the same document. The card can show them. The click reveals nothing the list did not already hold, and a live update refreshes both from the same write. The list is still one request.

## The list can carry the record

Full records sound large. On a list that fits one screen, most of that size is repetition, and compression takes it away. Protobuf and Brotli together shrink a listing response by 50 to 200 times. Often Brotli on the JSON you already send is enough.

A list that ships full records usually shows 30 to 100 of them, and the page is capped around 200. Two hundred complete records come back at about 50 KB with Brotli.

Many products never show more than about a thousand records: a team's tasks, the devices on one site, a short catalog, a patient's recent visits. Those lists can carry the whole record. After Brotli, the response is still one small request. The detail endpoint was saving a cost the listing can already pay.

## When you still want a request

The title says "might." A few requests still earn their place, and none of them is the request that paints the page.

A long history log, a file's bytes, a value that changes every few seconds, or a value that differs for every viewer stays on its own request. The page can open without that piece, and the click does not wait on it.

Past the cap, the device keeps the records it was actually given. A narrower query is how the rest arrive. A catalog of tens of thousands does not belong in one page, and a detail request is a fair way to open a row the list never carried.

Creating and editing still go to the server. The stored list is the read model. A stored record grows older than the server until the next listing response or the next live update replaces it. Queuing those writes for later is a different design. Replaying an edit after the link returns can land on a record someone else has already changed. For many products the honest offline behavior is to keep the record readable and leave the edit until the server is reachable. A screen that is filled entirely on the spot, where the link is often gone for the whole visit, can keep a short queue of its own. That queue is local to that screen.

## Conclusion

You might not need a detail request. On a personal, bounded list, send the whole record in the listing, leave the heavy and the volatile fields on their own requests, and compress it. The click becomes a lookup. Live updates write the record the click already drew. The card can be as rich as the page. For a few hundred rows, Brotli keeps that response around the size of a small image.
