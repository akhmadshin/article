# You might not need detail requests

Data for a screen arrives in two steps. First a list. Then a live subscription. Both write one local store, and the screen reads only that store.

## The list is a snapshot

The client requests the list of entities. Each item is the whole entity the screen shows. The client stores the response. The list on screen is that store. Opening an item finds it by id and draws it. The open does not send another request.

## The subscription is the stream

After the list is stored, the client opens a WebSocket subscription for that entity. The connection stays open. A message adds an entity, replaces one, or removes one. The store changes, and the screen follows the store. The message does not cause a request for that entity.

The list and the open page stay in agreement because they are two views of one copy.

## When the stream stops

If the subscription drops, the client requests the list again. That response replaces the store. Then the client subscribes again. Until the new list arrives, the screen keeps reading the store it already has.

With no network, the client does not open the subscription. The last snapshot stays readable, and an item already in it still opens.

## What stays outside this flow

A piece that is too large, or that changes on its own, stays on a separate request. The screen can open without it. Creating and editing still go to the server. The next list response, or the next message, brings the result back into the store.

An entity that has never arrived in a list or in a message is not in the store. Opening it does not go and fetch it.

## Conclusion

One list response fills the store. One subscription keeps that store current. The screen reads the store, including the page opened from the list. A detail request is not part of this flow.
