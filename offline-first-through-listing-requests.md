# Offline-first through the listing request

A detail page can open at once when the listing request already returned the whole record. The client stores that response. A click finds the record by id and draws it. That path makes no second request.

The same store is the offline copy. A record this device has already received opens again with no network, because its bytes never left the device.

## The list is the page

The listing response includes every field the detail page shows. The client writes that response down. Navigation is a lookup. A hit renders the page. A miss means this device has not received that record in a list yet.

Open the same record later, online or offline. The route reads the store first. Offline, a stored record still renders. When the network returns, load the list again and replace each stored record with the new copy.

```text
open(id):
  record = store[id]
  if record exists:
    show record
    return
  if offline:
    show "not on this device yet"
    return
  record = fetch record(id)
  store[id] = record
  show record
```

A record the device has never received is the only case that still needs its own request. Offline, that case stays empty. The copy already in the store still opens.

## The response stays small

Full records sound large. On a list that fits one screen, most of that size is repetition, and compression takes it away. Protobuf and Brotli together shrink a listing response by 50 to 200 times. Often Brotli on the JSON you already send is enough.

A list that ships full records usually shows 30 to 100 of them, and the page is capped around 200. Two hundred complete records come back at about 50 KB with Brotli.

Many products never show more than about a thousand records: a team's tasks, the devices on one site, a short catalog, a patient's recent visits. Those lists can carry the whole record. After Brotli, the response is still one small request.

Leave the heavy parts off the page. A long history log, a file's bytes, a value that changes every few seconds, or a value that differs for every viewer, stays on its own request. The listing carries the fields the detail page shows on an ordinary visit.

## Where this fits

The lists that fit are personal and bounded. A few hundred records can travel as the records themselves. Opening one no longer pays for a second round trip, and the detail page still opens with the radio off.

Past the cap, the device keeps the records it was actually given. A narrower query is how the rest arrive. A catalog of tens of thousands does not belong in one page.

## Writes are a separate step

The stored list is the read model. Creating and editing still go to the server. A stored record grows older than the server until the next listing response replaces it.

Queuing those writes for later is a different design. Replaying an edit after the link returns can land on a record someone else has already changed. For many products the honest offline behavior is to keep the record readable and leave the edit until the server is reachable. A screen that is filled entirely on the spot, where the link is often gone for the whole visit, can keep a short queue of its own. That queue is local to that screen.

## Conclusion

Send the whole record in the listing request, leave the heavy and the volatile fields off that response, and compress it. Opening a page is a lookup in what the device already stored. The lookup is instant, and it still works offline. For a list of a few hundred rows, Brotli keeps that response around the size of a small image.
