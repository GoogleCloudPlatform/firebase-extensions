## Complete your installation

Make sure you enabled data **read & write access in Cloud Audit Log** for Vertex AI API. The instructions to enable are as follows:

- [Visit this page](https://console.cloud.google.com/iam-admin/audit?cloudshell=false) and ensure that you have selected the project you’d like to install this extension in, using the project picker.
- Filter for “Vertex AI API” and click on the checkbox next to it. A new panel should appear on the right side of the page.
- On the new panel, click on the checkboxes next to “Data Read” and “Data Write”, and click Save.

## Try it out

Once processing is complete, a Callable function will be available to the user to use for queries. Queries are just a string that will be matched against all data in the Index.

> Note: Because `queryIndex` enforces Firebase App Check and requires a signed-in Firebase Auth user, call it from your client application using the Firebase Client SDK with App Check and Auth initialized (see **Example client integration** below).

Sample response:

```json
{
  "nearestNeighbors": [
    {
      "id": "0",
      "neighbors": [
        {
          "datapoint": {
            "datapointId": "zVnAFpQQd6LDntOPhWlk",
            "crowdingTag": {
              "crowdingAttribute": "0"
            }
          },
          "distance": 0.40997931361198425
        },
        {
          "datapoint": {
            "datapointId": "VjdCBMgq939nUB846TZ2",
            "crowdingTag": {
              "crowdingAttribute": "0"
            }
          },
          "distance": 0.36510562896728516
        },
        ...
      ]
    }
  ]
}

```

The response contains** only document IDs**, not the full data, since the extension shouldn’t be bypassing any security rules defined by the developer. The app can then get the documents using a client SDK.

## Example client integration

Now that you have an index with data in it, you can run text similarity search queries directly from your client application. Note that this Callable Function is protected by App Check and requires that you are signed in with a [Firebase Auth](https://firebase.google.com/docs/auth) call the Function from your client application.

```js
import firebase from "firebase";
import { getFunctions, httpsCallable } from "firebase/functions";

const functions = getFunctions();
const search = httpsCallable(functions, `ext-${param:EXT_INSTANCE_ID}-queryIndex`);

// run search
await search({ query: searchQuery })
  .then(async (result) => {
    // get results
    const { nearestNeighbours } = result.data;
    const paths  = nearestNeighbours.neighbours.map($ => $.datapoint.datapointId);

    // fetch documents from Firestore using the ids...
});
```

Depending on your security rules, you may need to add additional filters to the Firestore query for retrieving the actual document content to prevent Firestore from returning permission errors.

### Error Handling

If there are any errors during the query process, the extension will log the error message in the Cloud Functions logs. Make sure to monitor these logs and handle any errors appropriately in your application.

## Updating from a version before 0.3.0

Version 0.3.0 replaces the retired `embedding-001` (Gemini API) and `textembedding-gecko@001` (Vertex AI) models with `gemini-embedding-001`. If you use the Gemini API or Vertex AI embeddings method, the vectors already in your index were made by the old model and can't be compared with the new ones, so search results will be wrong until every document is embedded again. Installs using Universal Sentence Encoder are not affected.

The extension only backfills existing documents when it is installed, so to embed them again:

1. In the [Vertex AI Vector Search console](https://console.cloud.google.com/vertex-ai/matching-engine/indexes), undeploy the extension's index from its endpoint, then delete the index and the index endpoint. Until you do, they keep costing money.
2. Uninstall this extension instance.
3. In the [Firestore console](https://console.firebase.google.com/project/_/firestore/data), delete the `metadata` document in the `_ext-${param:EXT_INSTANCE_ID}` collection. It still points at the deleted index, so if you skip this, documents written while the new index is being set up are sent to the old one and never reach the new index.
4. Install the extension again with **Do backfill?** set to **Yes**. You can use the same instance ID, collection and settings.

Setting up the new index takes about 2 hours, as on a first install.

## Uninstalling the Extension

The extension does not delete or undeploy the Matching Engine Index automatically when you uninstall the extension. Vertex AI charges by node hour when hosting a Matching Engine Index, so your project will continue to incur costs until you manually undeploy the index. Instructions for undeploying an index are available [here](https://cloud.google.com/vertex-ai/docs/matching-engine/deploy-index-public#undeploy-index).

## Monitoring

As a best practice, you can [monitor the activity](https://firebase.google.com/docs/extensions/manage-installed-extensions#monitor) of your installed extension, including checks on its health, usage, and logs.
