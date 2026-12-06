pipeline {
  agent any
  options { timestamps(); disableConcurrentBuilds(); buildDiscarder(logRotator(numToKeepStr: '20')) }
  parameters { string(name: 'PORT', defaultValue: '8088', description: 'Host port') }
  environment { IMAGE = 'zest-web' }
  stages {
    stage('Get source') { steps { checkout scm } }
    stage('Lint') { steps { bat 'docker build --target lint -t %IMAGE%:lint .' } }
    stage('Build image') { steps { bat 'docker build -t %IMAGE%:%BUILD_NUMBER% -t %IMAGE%:latest .' } }
    stage('Deploy') { steps { bat 'docker compose -p zest-main up -d --no-build --force-recreate' } }
    stage('Smoke test') {
      steps {
        powershell '''
          $base = "http://localhost:$env:PORT"
          foreach ($p in "/","/recipes","/about","/sw.js") {
            $ok = $false
            1..10 | ForEach-Object { if (-not $ok) { try { $ok = (Invoke-WebRequest "$base$p" -UseBasicParsing).StatusCode -eq 200 } catch { Start-Sleep 3 } } }
            if (-not $ok) { throw "FAILED $p" }
          }
          try { Invoke-WebRequest "$base/no-such-page" -UseBasicParsing; throw "expected 404" } catch { if ($_.Exception.Response.StatusCode.value__ -ne 404) { throw } }
        '''
      }
    }
  }
  post { always { bat 'docker image prune -f' } }
}
