pipeline {
    agent any
    
    environment {
        DOCKER_HUB_USER = 'mageshforstudy'
        DOCKER_CREDENTIALS_ID = 'docker-hub-credentials'
        
        // Match the repository naming conventions
        IMAGE_FIRST = 'microservice-first'
        IMAGE_SECOND = 'microservice-second'
        
        TAG = "${env.BUILD_NUMBER}"
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scmGit (
                    branch: [[name: 'main']],
                    userRemoteConfigs:[[
                    credentialsId: 'github-creds',
                    url: 'https://github.com/MangeshGot/vite-microservice-application.git'
                    ]]
                )
            }
        }
        stage('Build Docker Images') {
            steps {
                script {
                    // Parallel building saves pipeline execution time
                    parallel(
                        "Microservice 1": {
                            dir('Microservice-1') {
                                img1 = docker.build("${DOCKER_HUB_USER}/${IMAGE_FIRST}:${TAG}")
                            }
                        },
                        "Microservice 2": {
                            dir('Microservice-2') {
                                img2 = docker.build("${DOCKER_HUB_USER}/${IMAGE_SECOND}:${TAG}")
                            }
                        }
                    )
                }
            }
        }
        
        stage('Push to Docker Hub') {
            steps {
                script {
                    docker.withRegistry('', DOCKER_CREDENTIALS_ID) {
                        // Push Microservice-1 tags
                        img1.push("${TAG}")
                        img1.push('latest')
                        
                        // Push Microservice-2 tags
                        img2.push("${TAG}")
                        img2.push('latest')
                    }
                }
            }
        }
        
        stage('Update Manifests & Deploy') {
            steps { 
                script {
                    // 1. Substitute BUILD_TAG_PLACEHOLDER with the active Jenkins Build Number
                    sh "sed -i 's|BUILD_TAG_PLACEHOLDER|${TAG}|g' Microservice-1/k8s/deployment.yaml"
                    sh "sed -i 's|BUILD_TAG_PLACEHOLDER|${TAG}|g' Microservice-2/k8s/deployment.yaml"
                }
            }
        }
    }
    
    post {
        always {
            script {
                // Secure cleanup prevents your Jenkins build agent's storage from filling up
                sh "docker rmi ${DOCKER_HUB_USER}/${IMAGE_FIRST}:${TAG} || true"
                sh "docker rmi ${DOCKER_HUB_USER}/${IMAGE_SECOND}:${TAG} || true"
            }
        }
        aborted { echo "Pipeline aborted at stage: ${currentBuild.currentStage}" }
        failure { echo "Pipeline failed at stage: ${currentBuild.currentStage}" }
        success { echo "Pipeline completed successfully!" }
    }
}
