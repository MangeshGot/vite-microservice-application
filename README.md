# Vite Microservice Application

This repository contains a modular microfrontend architecture implemented with React 19, TypeScript, and Vite. It is composed of a Host Shell container and an embedded Remote App widget designed to build and scale independently.

---

## Architecture Diagram

```mermaid
graph TD
    Client["Client (Browser)"] -- "http://<alb-dns-name>/" --> ALB["AWS Application Load Balancer (Ingress)"]
    ALB -- "Path: /" --> Host["Microservice-1 (Host Shell) <br> Port 5173 / 8081"]
    ALB -- "Path: /microservice-2-app/*" --> Remote["Microservice-2 (Remote App) <br> Port 5174 / 8082"]
    Host -- "Loads bundle dynamically" --> Remote
    Host -- "Broadcasts events (host-to-remote)" --> Remote
    Remote -- "Triggers events (remote-to-host)" --> Host
```

---

## Recent Refactoring & Renaming Summary

We have recently completed a clean refactoring of the codebase to update naming conventions and unify configuration:

1. **Directory Restructuring**:
   - Renamed `micro-sample` directory to **`Microservice-1`** (Host Shell).
   - Renamed `micro-sample2` directory to **`Microservice-2`** (Remote Standalone).
2. **Application Metadata & UI Text**:
   - Changed package identifiers, index.html page titles, navigation bars, headers, and logs inside components to refer to `Microservice-1` and `Microservice-2`.
   - Renamed the custom web element mount target to `microservice-2-app`.
3. **Docker Configurations**:
   - Swapped out default tags to point to the `mangeshforstudy` repository space.
   - Built and verified local images: `mangeshforstudy/microservice-first:v2.0.0` and `mangeshforstudy/microservice-second:v2.0.0`.
4. **Unified Ingress Control**:
   - Consolidated all path-based routing under **[Microservice-1/k8s/ingress.yaml](file:///home/mangesh/Documents/vite-microservice-application/Microservice-1/k8s/ingress.yaml)**.
   - Deleted the redundant `ingress.yaml` file from `Microservice-2/k8s/` to avoid conflicts.

---

## Local Development

### 1. Running Locally (Vite Dev Servers)
First install dependencies in both directories, then start the dev servers:
- **Microservice-1 (Host)**:
  ```bash
  cd Microservice-1 && npm install && npm run dev
  # Serves the Control Center on http://localhost:5173/
  ```
- **Microservice-2 (Remote)**:
  ```bash
  cd Microservice-2 && npm install && npm run dev
  # Serves the standalone widget on http://localhost:5174/microservice-2-app/
  ```

### 2. Running Locally (Docker Containers)
You can run the built production Docker images locally on mapped ports:
- **Microservice-1 (Host)**:
  ```bash
  docker run -d -p 8081:80 mangeshforstudy/microservice-first:v2.0.0
  # Accessible via http://localhost:8081/
  ```
- **Microservice-2 (Remote)**:
  ```bash
  docker run -d -p 8082:80 mangeshforstudy/microservice-second:v2.0.0
  # Accessible via http://localhost:8082/
  ```

---

## Production Deployment to Amazon EKS

> [!TIP]
> If you need to provision the Amazon EKS cluster infrastructure first, you can reference the [EKS Deployment Terraform Script using modules](https://github.com/MangeshGot/AWS_Terraform_Script/tree/main/03_EKS_Deploy_using_modules).

To deploy this microfrontend architecture to **Amazon EKS**, follow this step-by-step guide:

### Step 1: Build and Push Docker Images
First, you need to build the Docker images and push them to **Docker Hub** under your repository.

1. **Build the images locally:**
   ```bash
   # Build Host App (Microservice-1)
   docker build -t microservice-first:v2.0.0 ./Microservice-1

   # Build Remote App (Microservice-2)
   docker build -t microservice-second:v2.0.0 ./Microservice-2
   ```

2. **Tag and Push the images to Docker Hub:**
   ```bash
   # Log in to Docker Hub
   docker login --username mangeshforstudy

   # Tag the local images with Docker Hub repository path
   docker tag microservice-first:v2.0.0 mangeshforstudy/microservice-first:v2.0.0
   docker tag microservice-second:v2.0.0 mangeshforstudy/microservice-second:v2.0.0

   # Push Microservice-1
   docker push mangeshforstudy/microservice-first:v2.0.0

   # Push Microservice-2
   docker push mangeshforstudy/microservice-second:v2.0.0
   ```

### Step 2: Update Image Paths in Manifests
Ensure the `image` fields in both deployment manifests reference your Docker Hub repository:

- In [Microservice-1/k8s/deployment.yaml](file:///home/mangesh/Documents/vite-microservice-application/Microservice-1/k8s/deployment.yaml#L19), update:
  ```yaml
  image: mangeshforstudy/microservice-first:v2.0.0
  ```
- In [Microservice-2/k8s/deployment.yaml](file:///home/mangesh/Documents/vite-microservice-application/Microservice-2/k8s/deployment.yaml#L19), update:
  ```yaml
  image: mangeshforstudy/microservice-second:v2.0.0
  ```

### Step 3: Configure IAM and Install AWS Load Balancer Controller
Because your ingress configuration specifies `kubernetes.io/ingress.class: alb`, EKS requires the **AWS Load Balancer Controller** to provision the ALB.

1. **Create Identity Provider**:
   - Create an IAM OIDC Identity Provider for your EKS cluster using the 
   **EKS cluster OpenID Connect provider URL**.
   - Set the audience to `sts.amazonaws.com`.

2. **Create IAM Role & Attach Policy**:
   - Create an IAM role named `EKS-ALB-ROLE`.
   - Download the IAM policy file for the AWS Load Balancer Controller:
     ```bash
     curl -O https://raw.githubusercontent.com/kubernetes-sigs/aws-load-balancer-controller/v2.14.1/docs/install/iam_policy.json
     ```
   - Create the IAM Policy in AWS using the downloaded `iam_policy.json` and attach it to the `EKS-ALB-ROLE` role.
   - Update the **Trust Relationship** of `EKS-ALB-ROLE` using the cluster's OIDC URL ID to allow the service account to assume the role.

3. **Apply the Service Account**:
   - Associate the created IAM role to your Kubernetes service account by running:
     ```bash
     kubectl apply -f Microservice-1/k8s/service-account.yaml
     ```

4. **Install the Controller via Helm**:
   ```bash
   # Add eks-charts repository
   helm repo add eks https://aws.github.io/eks-charts
   helm repo update

   # Install the controller
   helm install aws-load-balancer-controller eks/aws-load-balancer-controller \
     -n kube-system \
     --set clusterName=<your-eks-cluster-name> \
     --set serviceAccount.create=false \
     --set serviceAccount.name=aws-load-balancer-controller
   ```

### Step 4: Deploy the Applications

You can deploy the applications either by using the raw Kubernetes manifests or by using the newly created Helm chart.

#### Option A: Deploying with Helm (Recommended)
The Helm chart is located under [helm/vite-microservice-app](file:///home/mangesh/Documents/vite-microservice-application/helm/vite-microservice-app/). It packages both microservices, configures EKS Pod Identity / service accounts, and manages the unified ingress rules.

1. **Deploy using Helm:**
   Deploy to the `microservice` namespace (creates the namespace if it does not exist):
   ```bash
   helm install vite-app ./helm/vite-microservice-app -n microservice --create-namespace
   ```

2. **Customizing configurations:**
   You can modify parameters in `helm/vite-microservice-app/values.yaml` or override them during install:
   ```bash
   helm install vite-app ./helm/vite-microservice-app \
     -n microservice \
     --create-namespace \
     --set serviceAccount.annotations."eks\.amazonaws\.com/role-arn"="arn:aws:iam::487337210283:role/mangesh-cluster-pod-identity-role" \
     --set microservice1.replicaCount=3
   ```

#### Option B: Deploying with raw Manifests
Apply the manifests to your EKS cluster. **Important**: Since we consolidated the path-based routing into the Host's ingress resource, we will only deploy the Host's ingress manifest.

```bash
# 1. Create the namespace (if needed)
kubectl create namespace microservice

# 2. Deploy Microservice-2 (Remote) resources
kubectl apply -f Microservice-2/k8s/deployment.yaml -n microservice
kubectl apply -f Microservice-2/k8s/service.yaml -n microservice

# 3. Deploy Microservice-1 (Host) resources
kubectl apply -f Microservice-1/k8s/deployment.yaml -n microservice
kubectl apply -f Microservice-1/k8s/service.yaml -n microservice

# 4. Deploy the unified Ingress (provisions the ALB and sets up routing)
kubectl apply -f Microservice-1/k8s/ingress.yaml -n microservice
```

### Step 5: Verify the Deployment
Once deployed, the AWS Load Balancer Controller will create an Application Load Balancer in your VPC.

1. **Get the ALB DNS endpoint:**
   ```bash
   # If you deployed using Helm:
   kubectl get ingress vite-app-ingress -n microservice

   # If you deployed using raw manifests:
   kubectl get ingress microservice-1-ingress -n microservice
   ```
2. **Access the Application**:
   - Entering the ALB address (`http://<alb-dns-name>/`) will serve the Host Shell.
   - The Host Shell dynamically fetches the Remote bundle from `http://<alb-dns-name>/microservice-2-app/assets/main.js`, which is routed to the Remote Service via the ALB.
   - **Note**: Ensure you access the page using **`http`** and not `https`, as SSL certificates and listening port 443 are not configured.

### Step 6: Map Domain using Amazon Route 53 (Recommended)
If your domain is registered in or uses Route 53 for DNS, the process is simple and highly efficient because you can use Alias Records.

1. Open the Route 53 Console and go to **Hosted Zones**.
2. Select your domain.
3. Click **Create record**.
4. Configure the record details:
   - **Record name**: Leave it blank if you want the root domain (`example.com`), or enter `www` for `www.example.com`.
   - **Record type**: Choose **A**.
   - **Alias**: Toggle the Alias switch to **On**.
5. **Route traffic to**:
   - **Choose endpoint**: Select **Alias to Application and Classic Load Balancer**.
   - **Choose Region**: Select the region where your Load Balancer was created (e.g., `us-east-1`).
   - **Choose load balancer**: Select your Load Balancer from the list.
6. Click **Create records**.