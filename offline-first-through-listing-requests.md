# You might not need detail requests

Data for a screen arrives in two steps. First a list. Then a live subscription. Both write one local store, and the screen reads only that store. This flow is for a bounded list, one the client can store in full.

## The list is a snapshot

The root of the application requests the list of entities. The list page does not, and the entity page does not. Each item carries every field the detail screen shows. The list that fits this flow is a bounded working set, on the order of tens or a few hundred records: a team's tasks, the devices on one site, a short catalog, a patient's recent visits. A catalog of tens of thousands does not belong in one response. The client stores the response. Every screen reads that store. Opening an item finds it by id and draws it. Soft navigation does not send another network request.

## The subscription is the stream

After the list is stored, the client opens a WebSocket subscription for that entity. The connection stays open. A message adds an entity, replaces one, or removes one. The store changes, and the screen follows the store. The message does not cause a request for that entity.

The list and the open page stay in agreement because they are two views of one copy.

## A hard reload waits for the list

A click inside the running application reads the store and shows the entity at once. A hard reload of the entity page is different. The store is empty again, and that page has no request of its own. The root starts the list request, and the page waits until the whole list returns. Someone who reloaded one entity waits for every entity in the list.

## When the stream stops

If the subscription drops, the client requests the list again. That response replaces the store. Then the client subscribes again. Until the new list arrives, the screen keeps reading the store it already has.

## Offline is the same read

Offline took nothing new. The screen already reads the store, and the store already holds the whole entity. The store stays on the device, so the last list is still there when the network is gone.

With no network, the root does not request the list and does not open the subscription. A click finds the entity by id, the same lookup as online. The user sees a "You're offline" message and the date the last list of entities was downloaded. The entities on screen are that list.

Coming back online is the ordinary start. The root requests the list, the response replaces the store, and the subscription opens again.

## Brotli compresses the list

The list is one JSON response, and the same field names repeat. When no field holds a very long text, Brotli compresses that response by 100 to 200 times. Replacing JSON with Protobuf sometimes compresses the data another two or three times.

## What stays outside this flow

A piece that is too large, or that changes on its own, stays on a separate request. The screen can open without it. Creating and editing still go to the server. The next list response, or the next message, brings the result back into the store.

An entity that has never arrived in a list or in a message is not in the store. Opening it does not go and fetch it.

## Conclusion

One list response fills the store. One subscription keeps that store current. The screen reads the store, including the page opened from the list. A detail request is not part of this flow, and offline is that same read with the list request and the subscription left idle. The cost is a hard reload: the entity page waits for the list the root requests.
