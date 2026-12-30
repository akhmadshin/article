# You might not need detail requests

With a connection, the root fills one store in two steps. First a list. Then a live subscription. The screen reads the entity from that store. Offline, the root sends neither. This flow is for a bounded list, one the client can store in full.

## The list is a snapshot

The root of the application requests the list of entities and outlives the list page and the entity page. Each item carries every field the detail screen shows. The fields are short, with no long text. The list that fits this flow is a bounded working set, on the order of tens or a few hundred records: a team's tasks, the devices on one site, a short catalog, a patient's recent visits. A catalog of tens of thousands does not belong in one response. The client stores the response. Every screen reads that store. Opening an item finds it by id and draws it. Soft navigation does not send another network request.

## The subscription is the stream

The root owns the one subscription for this list. It opens after the list is applied or discarded.

A list response carries a resume token. The token is the snapshot's place in the sequence of changes, so a change after the snapshot is not lost. The store keeps the token of the last list or message it applied. A list applies only when it answers the request this root still has open. Any other response is discarded. With no token yet, that list is applied. Later, the list replaces the store only when its token is ahead. Otherwise the list is discarded. The subscription starts at the token the store has after that decision.

A message carries the same fields as a list row. It adds an entity, replaces one, or removes one. Its token is its place in that same sequence. The store applies the message when its token is the next one, and keeps it. A token already passed is discarded. A token further on is a gap, and the client drops the subscription. An applied message does not cause a request. Opening an item does not send a subscription of its own. The screen follows the store.

## The store stays on the device

The store is durable on the device. The entity page never has a request of its own. A click inside the running application reads the store and shows the entity at once.

A hard reload and a pasted link are the same entry. If the snapshot contains the open id, the screen paints that entity at once. The root requests the full list. Until that request finishes, the screen is showing the snapshot. While a screen is showing that snapshot and a list request is open, it shows a message that the data is cached and the date the store last applied a list or a message. The open entity changes only when the list's token is ahead. Applying that list updates the open entity and every other entity together.

If the snapshot lacks the id, or the device has no snapshot, the page waits for that list. There is nothing else to paint.

If the list request fails and the snapshot contains the open id, the screen keeps that entity and shows the failure. If the snapshot lacks the id, or there is no snapshot, there is still nothing to paint, and the page shows the failure. When the device can send a request, the root requests the list again.

When the viewer changes, the client drops the subscription and any list request still open, then clears the store. A response to a dropped request is discarded. One root then requests the new viewer's list.

## When the stream stops

If the subscription drops and the device can send a request, the client requests the list again. That list applies only when it answers the request still open. With no token yet, it is applied. Later, it replaces the store only when its token is ahead. The subscription starts at the token the store then has. Until the request finishes, the screen keeps reading the store it already has. If the request fails, the screen keeps the store and shows the failure. When the device can send a request, the root requests the list again.

With no network, the root sends nothing.

## Offline is the same read

With no network, the root does not request the list and does not open the subscription. The user sees a "You're offline" message. If a snapshot is on the device, the screen paints it and shows the date the store last applied a list or a message. The entities on screen are the ones in the store. With no snapshot, there is nothing to paint.

Coming back online is the ordinary start. The device can send a request, so the root requests the list as it does when the stream stops.

## Brotli compresses the list

The list is one JSON response, and the same field names repeat. With short fields and no long text, a bounded list stays a small response. Brotli removes those repeated names on the wire. The store the client keeps is the parsed list. Compression does not shrink that memory.

## What stays outside this flow

A file's bytes stay on a separate request. A long history stays on a separate request. A value that changes on its own clock stays on a separate request. A value that differs for every viewer stays on a separate request. The screen can open without the extra piece.

An entity that has never arrived in a list or in a message is not in the store. Opening it does not go and fetch it. While a list request is open, a missing id is still a wait. When the list has returned and the id is absent, the page says the record is not on this device. When a message removes the open entity, the page follows the store and shows that same absence.

Creating and editing still go to the server. The stored list is the read model. This design does not queue writes. The edit sits in the open form and lasts only as long as that form does. Offline keeps the record readable and leaves the form unsent. The next list response, or the next message, brings the server result back into the store. The store does not show the write before that. The form stays the user's copy.

A row the list never carried, on a catalog too large for one response, is a detail request. That request is outside this flow.

## Conclusion

One list fills the store when it answers the open request and its token is ahead, and the first such list fills an empty store. One subscription, started at the token the store then has, keeps that store current. The screen reads the store, including the page opened from the list. Offline is that same read with the list request and the subscription left idle. With a connection, a device with no snapshot waits for the list the root requests. With no network, that device paints nothing and shows "You're offline." A device with a snapshot shows it until a list that answers the open request and carries a token ahead of the store replaces it. Use this flow when the working set is the whole list and each row carries the fields the screen shows. Keep a detail request when the row is only a summary, when the list is a page of a larger catalog, or when this flow does not list that collection.
