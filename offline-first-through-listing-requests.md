# Offline-first through listing requests

Instant navigation on card click paints the detail page from the card. The card already holds the image, the title, and the description, so the first screen is ready while the rest of the entity is still on the way.

Put the whole entity in the listing request. The detail page renders that stored object, and the same object is what the page reads when there is no network.

## The list is the entity

The listing response includes every field the detail page shows. The client keeps the list. A click finds the entity by id and draws it. The page does not wait, because the data arrived with the list.

The copy stays after the response. Open the same entity later, online or offline. The route reads the store. A hit is the page. A miss means this device has not listed that entity yet.

## From the first screen to the whole page

The card is the top of the detail page. It makes the first screen instant, and the body follows in a second request. The full entity in the list is the whole page. Instant navigation then covers every section, and an offline read covers those same sections. A field left out of the list is missing in both cases.

Send the fields the detail page renders. A field the page never shows is extra weight on every row.

In the previous article the link stores the card on click. Here the list already holds the entity, so the detail page looks it up by id.

## Read the list first

```js
function entityFromList(list, id) {
  return list?.find((entity) => entity.id === id);
}

async function openEntity(list, id) {
  const stored = entityFromList(list, id);
  if (stored) return stored;
  return fetchEntity(id);
}
```

When the entity is in the list, the page renders it. When it is not, the client asks the server. Offline, that ask fails, and a stored entity still renders. When the network returns, load the list again and replace each stored entity with the new copy.

## Limits

- Each field and each row makes the list response larger. Paginate. Offline covers the pages this device has loaded.
- A stored entity gets older than the server. The next listing response replaces it.
- A value that changes constantly, or a value that belongs to one viewer, stays on its own request.
- The list is the read model. Creating and editing still go to the server. Queuing those writes is a separate step.
- When the entity is too large for every row, keep the card. The first screen stays instant, and the body still arrives with the detail request.

## Conclusion

The listing request is the copy of the entity. Send what the detail page needs, keep it on the client, and opening the page is a lookup. That lookup is the instant navigation, and it is the offline read.
