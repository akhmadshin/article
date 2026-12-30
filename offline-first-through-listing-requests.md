# You might not need detail requests

With a connection, data for a screen arrives in two steps. First a list. Then a live subscription. Both write one local store, and the screen reads only that store. Offline sends neither. This flow is for a bounded list, one the client can store in full.

## The list is a snapshot

The root of the application requests the list of entities. The list page does not, and the entity page does not. Each item carries every field the detail screen shows. The list that fits this flow is a bounded working set, on the order of tens or a few hundred records: a team's tasks, the devices on one site, a short catalog, a patient's recent visits. A catalog of tens of thousands does not belong in one response. The client stores the response. Every screen reads that store. Opening an item finds it by id and draws it. Soft navigation does not send another network request.

## The subscription is the stream

The root owns one collection subscription. It opens after the list is applied. A message adds an entity, replaces one, or removes one. The store changes, and the screen follows the store. The message does not cause a request. Opening an item does not send a subscription of its own.

The list and the open page stay two views of one copy.

A list response carries a resume token. The subscription starts at that token, so a change that happened after the snapshot is not lost.

## The store stays on the device

The store is durable on the device. The entity page never has a request of its own. A click inside the running application reads the store and shows the entity at once.

A hard reload, a pasted link, and a new tab are the same entry. If a snapshot is already on the device, the screen paints it at once. The root still requests the full list, and that response replaces the snapshot only when it is newer than what the store has already applied. Someone who opened one entity still waits for every entity before the screen is current.

If the device has no snapshot, the page waits until the root's list returns. There is nothing else to paint.

## When the stream stops

If the subscription drops, the client requests the list again and subscribes again from the new token. The response replaces the store only when it is newer than what the store has already applied. Until that response arrives, the screen keeps reading the store it already has.

## Offline is the same read

Durability is the added requirement. The store is durable on the device, and the entity page never has a request of its own. The read is the same lookup the screen already uses.

With no network, the root does not request the list and does not open the subscription. The screen paints the snapshot it has. The user sees a "You're offline" message and the date that snapshot was downloaded. The entities on screen are that list.

Coming back online is the ordinary start. The root requests the list and subscribes again from the resume token in that response. The response replaces the store only when it is newer than what the store has already applied.

## Brotli compresses the list

The list is one JSON response, and the same field names repeat. With short fields and no long text, Brotli removes most of that repetition, which is why a bounded list of full records can stay a small response. Protobuf can shrink those same records further by dropping the repeated names before compression. The store the client keeps is the parsed list. Compression does not shrink that memory.

## What stays outside this flow

A file's bytes stay on a separate request. A long history stays on a separate request. A value that changes on its own clock stays on a separate request. A value that differs for every viewer stays on a separate request. The screen can open without the extra piece.

An entity that has never arrived in a list or in a message is not in the store. Opening it does not go and fetch it. When the list has returned and the id is absent, the page says the record is not on this device. When a message removes the open entity, the page follows the store and shows that same absence.

Creating and editing still go to the server. The stored list is the read model. This design does not queue writes. Offline keeps the record readable and leaves the edit until the server is reachable. The next list response, or the next message, brings the server result back into the store.

A row the list never carried, on a catalog too large for one response, is a detail request. That request is outside this flow.

## Conclusion

One list response fills the store. One subscription keeps that store current. The screen reads the store, including the page opened from the list. Offline is that same read with the list request and the subscription left idle. A device with no snapshot waits for the list the root requests. A device with a snapshot shows it until that list replaces it. Use this flow when the working set is the whole list and each row carries the fields the screen shows. Keep a detail request when the list is only a page of cards, when the catalog is too large for one response, or when the row never arrived in the list or the stream.
