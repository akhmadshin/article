# You might not need detail requests

Some applications have one main entity, and the rest of the application is built around it. The devices on one site are such a list: one collection, short fields, and no very long text such as a long article or a book. The intended payload is at most a thousand of those short-field rows in one response. Soft navigation is a move inside the running application, such as opening one device from the list, and it is instant because it sends no other network request. The root is the part of the application that outlives soft navigation: it loads the whole list once, on a long-lived HTTP response that begins with the list and then carries the later change messages, and it keeps that request out of those moves. The first open waits for the list, and that open is the slow one. A later hard reload or pasted link is a fresh load of the page, in the browser or from an address opened outside the running application, and it paints the snapshot, the copy of the list kept on the device, at once when that snapshot contains the open id. Offline reading uses that snapshot, and an entity card can show more fields, because each row already carries them.

## The list is a snapshot

The root of the application requests the list of entities and outlives soft navigation. Each item carries every field the detail screen shows. The fields are short. The list holds at most a thousand records: a team's tasks, the devices on one site, a short catalog, a patient's recent visits. A catalog of tens of thousands does not belong in one response. The client stores the response. Every screen reads that store. Opening an item finds it by id and draws it. Soft navigation does not send another network request.

## A thousand rows is the bound

A short-field row is a few hundred bytes to about two kilobytes. A thousand of them is a payload of a few hundred kilobytes to about two megabytes. On a mid-range mobile device, parsing that payload and holding the rows in the store takes on the order of tens of milliseconds and a few megabytes of memory. The store keeps every row. A screen that lists the rows virtualizes them, or otherwise avoids rendering all of them at once. Messages on the open response can add rows. If those adds, or an arriving list, push the store past a thousand records, the pattern is abandoned. That collection does not belong in one response.

## The subscription is the stream

The root owns the one subscription for this list. The list response is the start of that subscription. The client stores the list, and the same response continues with messages. Those messages are the changes after that list. The client applies them in arrival order. A later message for the same id wins. A change after the list arrives on that response.

A message names an entity by id and carries the same fields as a list row. It adds that id, replaces it, or removes it. The store holds one row per id. An add or a replace writes the row from the message, so a second write for the same id leaves one row. A remove deletes that id. A remove for an id that is not there leaves the store. The same message applied twice leaves the same store. An applied message does not cause a request. Opening an item does not send a subscription of its own. The screen follows the store.

## The store stays on the device

The store is durable on the device. It belongs to the viewer the list was loaded for. When the viewer changes, the root discards that list and does not paint it. If the device can send a request, the root requests the list for the viewer who is here. Until that list arrives, the page waits as it does when the device has no snapshot. A failed request does not restore the discarded list.

The entity page never has a request of its own. A click inside the running application reads the store and shows the entity at once.

A hard reload and a pasted link are the same entry. If the snapshot contains the open id, the screen paints that entity at once and does not wait for the network. The root requests the full list. The snapshot carries the time of its latest write. A stored list sets that time, and so does an applied message. While that list is in flight, the store stays the snapshot. The rows on screen stay the snapshot rows. The open entity stays the snapshot row for its id. The screen says the rows are that snapshot and shows that time.

The arriving list replaces the store. The snapshot message goes away, and every screen follows the new list. Messages on that same response then apply in arrival order, including a message that names an id the list did not carry. An add or a replace writes the row. A remove for an id that is not there leaves the store.

If the snapshot lacks the id, or the device has no snapshot, the page waits for that list. There is nothing else to paint. The open with no snapshot is the slow one.

If the list request fails, the screen keeps the store it already has. The message stays with that snapshot.

## When the stream stops

If the subscription drops and the device can send a request, the client stops reading that response and requests the list again. The new response is a new list followed by its own messages. Until that list arrives, the screen keeps reading the store it already has and keeps the snapshot message. The rows already painted stay. The screen shows the time of the latest write. A message from the response the client has stopped reading is not applied.

If the new list arrives while messages from the previous response are still in flight, the list replaces the store and those messages are not applied. A message applies only after the list on its own response, and only while the client is still reading that response and that list is still the store. After the store has been replaced, a message from the dropped response is not applied, whether or not the new list carries the id that message names.

Messages on the new response apply after the new list, in arrival order, including a message that names an id the list did not carry. An add or a replace writes the row. A remove for an id that is not there leaves the store.

If the client has more than one list request open, the list that arrives replaces the store, and a later list replaces it again. Messages apply on the response whose list is the store, in arrival order. A message from a response whose list is no longer the store is not applied, including one still in flight when the later list arrived.

If the request fails, the screen keeps the store and the snapshot message.

With no network, the root sends nothing.

## Offline is the same read

With no network, the root does not request the list and does not open the subscription. If a snapshot is on the device, the screen paints it, says the rows are that snapshot, and shows the time of its latest write. The entities on screen are the ones in the store. With no snapshot, there is nothing to paint.

Coming back online is the ordinary start. The device can send a request, so the root requests the list as it does when the stream stops.

## What stays outside this flow

A part the screen does not need in order to open the entity stays on a separate request. The screen draws the entity from the store whether or not that request succeeds.

An entity that has never arrived in a list or in a message is not in the store. Opening it does not go and fetch it. While a list request is open, a missing id is still a wait. When the list has returned and the id is absent, the page shows that absence. When a message removes the open entity, the page shows that same absence.

Creating and editing still go to the server. The stored list is the read model. The choice for this flow is to leave the store unchanged when a create or an edit is sent. The UI never shows a write the server later rejects. A failed write leaves the store as it is. The next list response, or the next message, brings the server result back into the store. With no network, a create or an edit is not sent. Applying the user's own write locally and reconciling it on the next message is outside this flow.

A row the list never carried, on a catalog too large for one response, is a detail request. That request is outside this flow.

## Conclusion

One list fills the store. That same response continues as the one subscription, and its messages keep the store current. The screen reads the store, including the page opened from the list. Offline is that same read with the list request and the subscription left idle. With a connection, a device with no snapshot waits for the list the root requests. That first open is the slow one. A later hard reload or pasted link paints the stored snapshot at once when it contains the open id, and shows the time of its latest write until the next list replaces it. With no network, a device with no snapshot paints nothing. A device with a snapshot keeps showing it and that time. Use this flow when the working set is the whole list and each row carries the fields the screen shows. Keep a detail request when the row is only a summary, when the list is a page of a larger catalog, or when this flow does not list that collection.
