# You might not need detail requests

Some applications have one main entity, and the rest of the application is built around it. If that entity doesn't have fields with long text (if it's not a long-article/book) and bellow 1000 entries, load its whole data in the listing request. In that article I describe architecture I choose to built such single-entity-centric app.

## Make listing requests return detail data

It might sound crazy and counter-intuitive, like breaking some law of web development. Usually listing requests are made to have fraction part of data while detail requests have full data. When listing requests response with full data, detail requests are redundant. It helped me greatly reduce amount of requests send to the server via prefetching.

## Load entities in \_\_root.tsx

Since that app is made for single entity, fetching its data in the root layout makes sense. App get entity data through the store, it never tries to fetch it directly; client-navigation never triggers entity fetch. Navigation to entity detail, finds it by id in the store and draws it.

## Further updates through WebSocket

I made entity list request return timestamp of response. I pass it to WebSocket connection to get updates from that time. When heartbeat (I used stomp.js) or network is lost, socket connection is compromised; I close socket connection, fetch listing request and subscribe again.

## The store stays on the device

&#x20;The store is durable on the device, it outlives user session. Opening app for a second time will use data from the store while listing request is loading.&#x20;

## Offline is the same read

With no network, the root does not request the list and does not open the subscription. If a snapshot is on the device, it's used to render app. With no snapshot, there is nothing to paint, so I show skeletons.

## Snapshot data message

Whenever app renders data from the store, at the top of the screen I show message "Reading data from HH:MM" (HH:MM -- time when data is loaded).&#x20;

 

 

## The list is a snapshot

Each item carries every field the detail screen shows. The list holds at most a thousand records: a team's tasks, the devices on one site, a short catalog, a patient's recent visits. A catalog of tens of thousands does not belong in one response. The client stores the response, and every screen reads that store. Opening an item finds it by id and draws it.

## A thousand rows is the bound

A short-field row is a few hundred bytes to about two kilobytes. A thousand of them is a payload of a few hundred kilobytes to about two megabytes. On a mid-range mobile device, parsing that payload and holding the rows in the store takes on the order of tens of milliseconds and a few megabytes of memory. The store keeps every row. A screen that lists the rows virtualizes them, or otherwise avoids rendering all of them at once. Messages on the open response can add rows. If those adds, or an arriving list, push the store past a thousand records, the pattern is abandoned. That collection does not belong in one response.

## The subscription is the stream

The root owns the one subscription for this list. The list response is the start of that subscription, and the same response continues with the changes after that list. The client applies those messages in arrival order, including a message that names an id the list did not carry. A later message for the same id wins.

A message names an entity by id, carries the same fields as a list row, and adds that id, replaces it, or removes it. The store holds one row per id. An add or a replace writes the row from the message. A remove for an id that is not there leaves the store. The same message applied twice leaves the same store. An applied message does not cause a request. Opening an item does not send a subscription of its own.

 

## When the stream stops

If the subscription drops and the device can send a request, the client stops reading that response and requests the list again. The new response is a new list followed by its own messages. Until that list arrives, the screen keeps the store and the snapshot message, and shows the time of the latest write. A message from the response the client has stopped reading is not applied.

A message applies only after the list on its own response, and only while the client is still reading that response and that list is still the store. After the store has been replaced, a message from the dropped response is not applied, whether or not the new list carries the id that message names, including one still in flight when the new list arrived.

If the client has more than one list request open, the list that arrives replaces the store, and a later list replaces it again. A message from a response whose list is no longer the store is not applied, including one still in flight when the later list arrived.

If the request fails, the screen keeps the store and the snapshot message.

With no network, the root sends nothing.

 

Coming back online is the ordinary start. The root requests the list and starts subscription.

## What stays outside this flow

A part the screen does not need in order to open the entity stays on a separate request. The screen draws the entity from the store whether or not that request succeeds.

An entity that has never arrived in a list or in a message is not in the store, and opening it does not fetch it. While a list request is open, a missing id is still a wait. When the list has returned and the id is absent, or a message removes the open entity, the page shows that absence.

Creating and editing still go to the server. The stored list is the read model. The choice for this flow is to leave the store unchanged when a create or an edit is sent. The UI never shows a write the server later rejects. A failed write leaves the store as it is. The next list response, or the next message, brings the server result back into the store. With no network, a create or an edit is not sent. Applying the user's own write locally and reconciling it on the next message is outside this flow.

A row the list never carried, on a catalog too large for one response, is a detail request outside this flow.

## Conclusion

One list fills the store. That same response continues as the one subscription, and its messages keep the store current. With a connection, a device with no snapshot waits for the list the root requests, and that first open is the slow one. A later hard reload or pasted link paints the stored snapshot at once when it contains the open id, and shows the time of its latest write until the next list replaces it. With no network, a device with no snapshot paints nothing. A device with a snapshot keeps showing it and that time. Use this flow when the working set is the whole list and each row carries the fields the screen shows. Keep a detail request when the row is only a summary, when the list is a page of a larger catalog, or when this flow does not list that collection.
