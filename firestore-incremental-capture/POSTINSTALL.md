## Enable PITR in the Google Cloud Console

Follow the guidelines here [here](https://firebase.google.com/docs/firestore/use-pitr#gcloud) to enable PITR on your current database.

## Creating a secondary Firestore database

```bash
   gcloud alpha firestore databases create --database=DATABASE_ID --location=LOCATION --type=firestore-native --project=${param:PROJECT_ID}
```

More information on this can be found [here](https://cloud.google.com/sdk/gcloud/reference/alpha/firestore/databases/create)

## Building the Dataflow Flex Template

Before this extension can run restoration jobs from BigQuery to Firestore, you must build the Dataflow Flex Template. This is a one-time process that you must perform before you can use the extension.

We have detailed the steps below, or there is a single script you can run which will perform all the steps for you [here](https://github.com/GoogleCloudPlatform/firebase-extensions/blob/main/firestore-incremental-capture/install/run.sh).

1. Find your extensions's service account email:

   ```bash
   gcloud iam service-accounts list --format="value(EMAIL)" --filter="displayName='Firebase Extensions ${param:EXT_INSTANCE_ID} service account' AND DISABLED=False" --project="${param:PROJECT_ID}"
   ```

   You can also do this through the console, by navigating to https://console.cloud.google.com/iam-admin/serviceaccounts?authuser=0&project=${param:PROJECT_ID}

2. [Configure the Artificat Registery](https://cloud.google.com/dataflow/docs/guides/templates/using-flex-templates?hl=en#configure):

```bash
  gcloud artifacts repositories create ${param:EXT_INSTANCE_ID} \
  --repository-format=docker \
  --location=${param:LOCATION} \
  --project=${param:PROJECT_ID} \
  --async
```

Configure Docker to authenticate requests for Artifact Registry:

```bash
gcloud auth configure-docker ${param:LOCATION}-docker.pkg.dev
```

3. Add required policy binding for the repository:

```bash
  gcloud artifacts repositories add-iam-policy-binding ${param:EXT_INSTANCE_ID} \
  --location=${param:LOCATION} \
  --project=${param:PROJECT_ID} \
  --member=serviceAccount:SERVICE_ACCOUNT_EMAIL \
  --role=roles/artifactregistry.writer
```

4. Add the required role for the extension service account to trigger Dataflow:

   ```bash
    gcloud projects add-iam-policy-binding ${param:PROJECT_ID} \
    --project ${param:PROJECT_ID} \
    --member=serviceAccount:SA_EMAIL \
    --role=roles/dataflow.developer
   ```

5. Add the required role for the extension service account to trigger Dataflow:

   ```bash
    gcloud projects add-iam-policy-binding ${param:PROJECT_ID} \
    --project ${param:PROJECT_ID} \
    --member=serviceAccount:SA_EMAIL \
    --role=roles/iam.serviceAccountUser
   ```

6. Add the required role for the extension service account to trigger Dataflow:

   ```bash
    gcloud projects add-iam-policy-binding ${param:PROJECT_ID} \
    --project ${param:PROJECT_ID} \
    --member=serviceAccount:SA_EMAIL \
    --role=roles/artifactregistry.writer
   ```

7. Download the JAR file for the Dataflow Flex Template [here](https://github.com/GoogleCloudPlatform/firebase-extensions/tree/main/firestore-incremental-capture-pipeline/target/restore-firestore.jar).
8. Run the following command to build the Dataflow Flex Template. Note that Cloud Storage buckets provisioned after September 30th 2024 are suffixed by `.firebasestorage.app` rather than `.appspot.com` and you should change the following command accordingly:

```bash
  gcloud dataflow flex-template build gs://${param:PROJECT_ID}.appspot.com/${param:EXT_INSTANCE_ID}-dataflow-restore \
    --image-gcr-path ${param:LOCATION}-docker.pkg.dev/${param:PROJECT_ID}/${param:EXT_INSTANCE_ID}/dataflow/restore:latest \
    --sdk-language JAVA \
    --flex-template-base-image JAVA11 \
    --jar /path/to/restore-firestore.jar \
    --env FLEX_TEMPLATE_JAVA_MAIN_CLASS="com.pipeline.RestorationPipeline" \
    --project ${param:PROJECT_ID}
```

## Triggering a restoration job

You can trigger a restoration job by calling the `onHttpRunRestoration` function (`https://${param:LOCATION}-${param:PROJECT_ID}.cloudfunctions.net/ext-${param:EXT_INSTANCE_ID}-onHttpRunRestoration`).

Before calling the endpoint:

1. Ensure the **Authorized restore principals** (`AUTHORIZED_RESTORE_PRINCIPALS`) extension parameter includes the comma-separated service account email(s) allowed to trigger restorations (for example `restore-runner@${param:PROJECT_ID}.iam.gserviceaccount.com`). Requests from principals not in this list (or if the parameter is empty) are rejected with `403 Forbidden`.
2. Restrict Cloud Functions IAM invoker access on `ext-${param:EXT_INSTANCE_ID}-onHttpRunRestoration` by removing `allUsers` and granting `roles/cloudfunctions.invoker` only to the authorized service account(s). Note that `firebase ext:update` and `firebase ext:configure` re-bind `allUsers` on `httpsTrigger` functions, so re-run this step after extension updates:

```bash
RESTORE_SA="restore-runner@${param:PROJECT_ID}.iam.gserviceaccount.com"

gcloud functions remove-iam-policy-binding ext-${param:EXT_INSTANCE_ID}-onHttpRunRestoration \
  --region=${param:LOCATION} \
  --project=${param:PROJECT_ID} \
  --member="allUsers" \
  --role="roles/cloudfunctions.invoker" || true

gcloud functions add-iam-policy-binding ext-${param:EXT_INSTANCE_ID}-onHttpRunRestoration \
  --region=${param:LOCATION} \
  --project=${param:PROJECT_ID} \
  --member="serviceAccount:${RESTORE_SA}" \
  --role="roles/cloudfunctions.invoker"
```

3. Invoke the endpoint using a Google OIDC identity token scoped to the function URL audience. Because `gcloud auth print-identity-token --audiences` requires service account credentials, human operators must impersonate an allowlisted service account (requires `roles/iam.serviceAccountTokenCreator` on `${RESTORE_SA}`) with `--include-email`:

```bash
RESTORE_SA="restore-runner@${param:PROJECT_ID}.iam.gserviceaccount.com"
FUNCTION_URL="https://${param:LOCATION}-${param:PROJECT_ID}.cloudfunctions.net/ext-${param:EXT_INSTANCE_ID}-onHttpRunRestoration"
curl -m 70 -X POST "${FUNCTION_URL}" \
  -H "Authorization: Bearer $(gcloud auth print-identity-token --impersonate-service-account="${RESTORE_SA}" --audiences="${FUNCTION_URL}" --include-email)" \
  -H "Content-Type: application/json" \
  -d "{\"timestamp\":$(($(date +%s) - 3600))}"
```
