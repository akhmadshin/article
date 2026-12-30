# You might not need detail requests

Data for a screen arrives in two steps. First a list. Then a live subscription. Both write one local store, and the screen reads only that store.

## The list is a snapshot

The root of the application requests the list of entities. The list page does not, and the entity page does not. Each item is the whole entity the screen shows. The client stores the response. Every screen reads that store. Opening an item finds it by id and draws it. The open does not send another request.

## The subscription is the stream

After the list is stored, the client opens a WebSocket subscription for that entity. The connection stays open. A message adds an entity, replaces one, or removes one. The store changes, and the screen follows the store. The message does not cause a request for that entity.

The list and the open page stay in agreement because they are two views of one copy.

## A hard reload waits for the list

A click inside the running application reads the store and shows the entity at once. A hard reload of the entity page is different. The store is empty again, and that page has no request of its own. The root starts the list request, and the page waits until the whole list returns. Someone who reloaded one entity waits for every entity in the list.

## When the stream stops

If the subscription drops, the client requests the list again. That response replaces the store. Then the client subscribes again. Until the new list arrives, the screen keeps reading the store it already has.

With no network, the client does not open the subscription. The last snapshot stays readable, and an item already in it still opens.

## What stays outside this flow

A piece that is too large, or that changes on its own, stays on a separate request. The screen can open without it. Creating and editing still go to the server. The next list response, or the next message, brings the result back into the store.

An entity that has never arrived in a list or in a message is not in the store. Opening it does not go and fetch it.

## Conclusion

One list response fills the store. One subscription keeps that store current. The screen reads the store, including the page opened from the list. A detail request is not part of this flow. The cost is a hard reload: the entity page waits for the list the root requests.
