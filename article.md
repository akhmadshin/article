# Instant navigation on card click

A detail page can open the moment a card is clicked. The card already has the image, the title, and the description. Render the next page from that data, and load the rest of the article in the background.

## TL;DR

Pass the card into the click. The detail page paints that card across the first screen while the full article request is still in flight. Here is a [demo](https://demo.akhmadshin.dev/).

## A click that waits

This demo withholds the next page until a detail request finishes. Click a card. The screen waits, then the article appears.

## A click that uses the card

Same list. Each link receives the card it wraps. The detail page opens on the image, title, and description from that card. The full article request runs after the click and fills in the body.

The list response is a set of cards. Each card is the top of its detail page. The body was never in the list, so it belongs under the first screen. A reader spends a moment on the title and description. The body request often finishes in that moment.

1. Click, wait for the detail response, render the page.
2. Click, render the card, fill in the rest when the detail response arrives.

## Pass the card through the link

Set placeholderData to the card. On click, store that object, then navigate. The detail page reads the stored card for the first paint. When the article response arrives, render that. When the request fails, show the error where the body would be.

### Card link

placeholderData is the card. The click stores it, then the router changes the page. The detail view uses the stored card until the article request resolves. A full version of this link is in the [starter](https://github.com/akhmadshin/start-perfect-navigation-media).

```jsx
<Link
  to="/blog/$postId"
  params={{ postId: card.id }}
  placeholderData={card}
>
  <ArticleCard card={card} />
</Link>

const handleClick = (event) => {
  onClick?.(event);
  setPlaceholderData(placeholderData);
};
```

## Limits

- The card can be older than the article. Replace it with the detail response so the page settles on server data.
- Every field added to the card increases the list payload. Keep the card to what the first screen shows.
- Storing the list for instant opens is cheap at the size of a normal page. A list of thousands of cards is a poor fit.

## Conclusion

The next page is the card, shown again, with the rest of the article loading behind it. Try the [demo](https://demo.akhmadshin.dev/).
