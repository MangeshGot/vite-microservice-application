To deploy this microfrontend architecture to **Amazon EKS (Elastic Kubernetes Service)**, you need to containerize the applications, push them to a registry, set up the AWS Load Balancer Controller, and apply the Kubernetes manifests.

Here is the step-by-step deployment guide:

---

### Step 1: Build and Push Docker Images
First, you need to build the Docker images and push them to a container registry, such as **Amazon ECR** (Elastic Container Registry) or Docker Hub.

1. **Build the images locally:**
   ```bash
   # Build Host App (App 1)
   docker build -t <your-registry>/micro-sample:v1.0.1 ./micro-sample

   # Build Remote App (App 2)
   docker build -t <your-registry>/micro-sample2:v1.0.1 ./micro-sample2
   ```

2. **Push the images to ECR:**
   ```bash
   # Log in to your AWS ECR Registry
   aws ecr get-login-password --region <region> | docker login --username AWS --password-stdin <aws_account_id>.dkr.ecr.<region>.amazonaws.com

   # Tag and Push App 1
   docker tag <your-registry>/micro-sample:v1.0.1 <aws_account_id>.dkr.ecr.<region>.amazonaws.com/micro-sample:v1.0.1
   docker push <aws_account_id>.dkr.ecr.<region>.amazonaws.com/micro-sample:v1.0.1

   # Tag and Push App 2
   docker tag <your-registry>/micro-sample2:v1.0.1 <aws_account_id>.dkr.ecr.<region>.amazonaws.com/micro-sample2:v1.0.1
   docker push <aws_account_id>.dkr.ecr.<region>.amazonaws.com/micro-sample2:v1.0.1
   ```

---

### Step 2: Update Image Paths in Manifests
Update the `image` fields in both deployment manifests to reference your registry URLs:

- In [micro-sample/k8s/deployment.yaml](file:///home/mangesh/Documents/sample/micro-sample/k8s/deployment.yaml#L19), update:
  ```yaml
  image: <aws_account_id>.dkr.ecr.<region>.amazonaws.com/micro-sample:v1.0.1
  ```
- In [micro-sample2/k8s/deployment.yaml](file:///home/mangesh/Documents/sample/micro-sample2/k8s/deployment.yaml#L19), update:
  ```yaml
  image: <aws_account_id>.dkr.ecr.<region>.amazonaws.com/micro-sample2:v1.0.1
  ```

---

### Step 3: Install AWS Load Balancer Controller
Because your ingress configuration specifies `kubernetes.io/ingress.class: alb`, EKS requires the **AWS Load Balancer Controller** to provision the ALB.

1. **Associate IAM Role**: Ensure the IAM role ARN specified in [service-account.yaml](file:///home/mangesh/Documents/sample/micro-sample/k8s/service-account.yaml#L7) has the required ALB creation policies.
2. **Apply the Service Account**:
   ```bash
   kubectl apply -f micro-sample/k8s/service-account.yaml
   ```
3. **Install the Controller via Helm**:
   ```bash
   helm install aws-load-balancer-controller eks/aws-load-balancer-controller \
     -n kube-system \
     --set clusterName=<your-eks-cluster-name> \
     --set serviceAccount.create=false \
     --set serviceAccount.name=aws-load-balancer-controller
   ```

---

### Step 4: Deploy the Applications
Apply the manifests to your EKS cluster. **Important**: Since we consolidated the path-based routing into the Host's ingress resource, we will only deploy the Host's ingress manifest.

```bash
# 1. Deploy App 2 (Remote) resources
kubectl apply -f micro-sample2/k8s/deployment.yaml
kubectl apply -f micro-sample2/k8s/service.yaml

# 2. Deploy App 1 (Host) resources
kubectl apply -f micro-sample/k8s/deployment.yaml
kubectl apply -f micro-sample/k8s/service.yaml

# 3. Deploy the unified Ingress (provisions the ALB and sets up routing)
kubectl apply -f micro-sample/k8s/ingress.yaml
```

---

### Step 5: Verify the Deployment
Once deployed, the AWS Load Balancer Controller will create an Application Load Balancer in your VPC.

1. **Get the ALB DNS endpoint:**
   ```bash
   kubectl get ingress micro-sample-ingress
   ```
2. **Access the Application**:
   - Entering the ALB address (`http://<alb-dns-name>/`) will serve the Host Shell (`micro-sample-service`).
   - The Host Shell dynamically fetches the Remote bundle from `http://<alb-dns-name>/remote-app/assets/main.js`, which is routed to `micro-sample2-service` via the ALB.