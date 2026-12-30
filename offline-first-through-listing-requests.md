# Offline-first through the listing request

A detail page can be instant, live, and rich when the listing request returns the whole record. The client stores that response. Soft navigation and hard navigation both read the store. A live update writes the same store. The detail request is gone.

Soft navigation is a click that stays inside the client. Hard navigation is a reload, a link opened fresh, or the app started again.

## Two approaches

**The default.** The listing returns a short row: a title, a status, a date. The detail page loads the record with its own request. Soft navigation waits on that request. Hard navigation waits on it again. The row stays thin so the list stays fast, and the card on the list cannot carry the fields the page needs. A live update can change the row. The open page is a second copy, and it moves only when its own request runs.

**The whole record.** The listing response includes every field an ordinary visit to the detail page shows. The client stores it, one record per id. Soft navigation finds the id and draws the record. Hard navigation draws the same record from the store, then loads the list again and replaces each stored record with the new copy. A live update replaces that stored record, so the list and the open page move together. There is no detail request on either path.

|                 | Default                                      | Whole record in the list                                      |
| --------------- | -------------------------------------------- | ------------------------------------------------------------- |
| Soft navigation | Wait for the detail request                  | Draw the stored record                                        |
| Hard navigation | Wait for the detail request again            | Draw the stored record, then refresh the list                 |
| Live update     | The row changes; the open page fetches again | One stored record changes; the list and the page both show it |
| The card        | Title, status, date                          | The same fields the page shows                                |
| Detail request  | One per open                                 | None                                                          |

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

An id that has never arrived in a listing, and has never arrived as a live update, has nothing to render. A new record reaches the device as a whole record, in the same shape as a row of the list. The page does not go and fetch it.

On a cold start the store is empty, so the first paint waits on one listing request. That single response fills every page the list can open. After that, soft navigation and hard navigation both paint from the device. The default pays for the list and then pays again for each record.

## Real time is the same copy

The live channel and the listing write one store. While the connection is up, updates fill the gap between listing responses, including while a page is open and including for a record that is only visible as a card. After a disconnect, the next listing response replaces the stored records, and the live channel continues from there.

Offline, the device reads the store and does not dial. The records already received open again, on a click and on a reload, because their bytes never left the device. A live update that arrived before the drop is already part of that copy.

## Rich cards

The default list can afford a title, a status, and a date. Comments, people, related records, file names, and permissions wait behind the detail request, so the card stays a summary of the page.

When the listing already carries those fields, the card and the page are the same document. The card can show them. Opening it reveals nothing the list did not already hold, and a live update refreshes the card and the page from the same write. The list is still one request.

## The response stays small

Full records sound large. On a list that fits one screen, most of that size is repetition, and compression takes it away. Protobuf and Brotli together shrink a listing response by 50 to 200 times. Often Brotli on the JSON you already send is enough.

A list that ships full records usually shows 30 to 100 of them, and the page is capped around 200. Two hundred complete records come back at about 50 KB with Brotli.

Many products never show more than about a thousand records: a team's tasks, the devices on one site, a short catalog, a patient's recent visits. Those lists can carry the whole record. After Brotli, the response is still one small request.

Leave the heavy parts off the page. A long history log, a file's bytes, a value that changes every few seconds, or a value that differs for every viewer, stays on its own request. Those requests are for a piece the page can open without. They are not a detail request, and the page does not wait on them.

## Where this fits

The lists that fit are personal and bounded. A few hundred records can travel as the records themselves. Past the cap, the device keeps the records it was actually given. A narrower query is how the rest arrive. A catalog of tens of thousands does not belong in one page.

## Writes are a separate step

The stored list is the read model. Creating and editing still go to the server. A stored record grows older than the server until the next listing response or the next live update replaces it.

Queuing those writes for later is a different design. Replaying an edit after the link returns can land on a record someone else has already changed. For many products the honest offline behavior is to keep the record readable and leave the edit until the server is reachable. A screen that is filled entirely on the spot, where the link is often gone for the whole visit, can keep a short queue of its own. That queue is local to that screen.

## Conclusion

Send the whole record in the listing request, leave the heavy and the volatile fields off that response, and compress it. Soft navigation and hard navigation become a lookup in one store. Live updates write that store, so the card and the page stay current together. The card can show the fields the page shows, because the list already paid for them. The detail request is gone. For a list of a few hundred rows, Brotli keeps that response around the size of a small image.
