# You might not need detail requests

Some applications have one main entity, and the rest of the application is built around it. This flow fits when that entity has no field of very long text, such as a long article or a book, and when there are no more than a thousand of them. The root loads the whole list once and keeps that request out of navigation. Soft navigation is instant. Offline reading uses the list stored on the device. An entity card can show more fields, because each row already carries them.

## The list is a snapshot

The root of the application requests the list of entities and outlives the list page and the entity page. Each item carries every field the detail screen shows. The fields are short. The list holds at most a thousand records: a team's tasks, the devices on one site, a short catalog, a patient's recent visits. A catalog of tens of thousands does not belong in one response. The client stores the response. Every screen reads that store. Opening an item finds it by id and draws it. Soft navigation does not send another network request.

## The subscription is the stream

The root owns the one subscription for this list. It opens after the list is stored. The subscription continues that snapshot. A change after the list is not lost.

A message carries the same fields as a list row. It adds an entity, replaces one, or removes one. An applied message does not cause a request. Opening an item does not send a subscription of its own. The screen follows the store.

## The store stays on the device

The store is durable on the device. The entity page never has a request of its own. A click inside the running application reads the store and shows the entity at once.

A hard reload and a pasted link are the same entry. If the snapshot contains the open id, the screen paints that entity at once. The root requests the full list. Until that request finishes, the screen is showing the snapshot. The returning list replaces the store, and every screen follows it.

If the snapshot lacks the id, or the device has no snapshot, the page waits for that list. There is nothing else to paint.

If the list request fails, the screen keeps the store it already has.

## When the stream stops

If the subscription drops and the device can send a request, the client requests the list again and subscribes again. Until the request finishes, the screen keeps reading the store it already has. If the request fails, the screen keeps the store.

With no network, the root sends nothing.

## Offline is the same read

With no network, the root does not request the list and does not open the subscription. If a snapshot is on the device, the screen paints it. The entities on screen are the ones in the store. With no snapshot, there is nothing to paint.

Coming back online is the ordinary start. The device can send a request, so the root requests the list as it does when the stream stops.

## What stays outside this flow

A piece the screen can open without stays on a separate request.

An entity that has never arrived in a list or in a message is not in the store. Opening it does not go and fetch it. While a list request is open, a missing id is still a wait. When the list has returned and the id is absent, the page shows that absence. When a message removes the open entity, the page shows that same absence.

Creating and editing still go to the server. The stored list is the read model. The next list response, or the next message, brings the server result back into the store.

A row the list never carried, on a catalog too large for one response, is a detail request. That request is outside this flow.

## Conclusion

One list fills the store. One subscription keeps that store current. The screen reads the store, including the page opened from the list. Offline is that same read with the list request and the subscription left idle. With a connection, a device with no snapshot waits for the list the root requests. With no network, that device paints nothing. A device with a snapshot shows it until the next list replaces it. Use this flow when the working set is the whole list and each row carries the fields the screen shows. Keep a detail request when the row is only a summary, when the list is a page of a larger catalog, or when this flow does not list that collection.
