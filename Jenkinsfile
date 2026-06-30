pipeline {
    agent any
    {
        // Replace with your Docker Hub username
        DOCKER_HUB_USER = 'mageshforstudy'
        // This must match the ID of the credentials you added in Jenkins
        DOCKER_CREDENTIALS_ID = 'docker-hub-credentials'
        // Name of your image
        IMAGE_NAME = 'vite-microservice'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }
        stage('Build Docker Image'){
            steps {
                script {
                    dockerImage = docker.build("${DOCKER_HUB_USER}/${IMAGE_NAME}:${env.BUILD_ID}")
                }
            }
        }
        stage('Push to Docker Hub'){
            steps{
                script {
                    docker.withRegistry('', DOCKER_CREDENTIALS_ID) {
                        dockerImage.push("${env.BUILD_ID}")
                        dockerImage.push('latest')
                    }
                }
            }
        }
        stage('Update k8s Manifest') {
            steps { 
                script {
                    sh "sed -i 's|BUILD_TAG_PLACEHOLDER|${env.BUILD_NUMBER}|g' Microservice-2/k8s/deployment.yaml"
                    sh "sed -i 's|BUILD_TAG_PLACEHOLDER|${env.BUILD_NUMBER}|g' Microservice-1/k8s/deployment.yaml"
                }
            }
        }
    }
    post {
        always {
            sh "docker rmi ${DOCKER_HUB_USER}/${IMAGE_NAME}:${env.BUILD_ID}"
        }
        aborted {
            echo "Current stage is: ${currentBuild.currentStage}"
        }
        failure {
            echo "Current stage is: ${currentBuild.currentStage}"
        }
        success {
            echo "Current stage is: ${currentBuild.currentStage}"
        }
    }
}
