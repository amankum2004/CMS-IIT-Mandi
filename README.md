### CMS Backend services


## Backend Setup (New)
```bash
git clone https://github.com/Davda-James/CMS-IITMandi.git
cd /unified/backend
```
(put the DB env in the docker-compose file), Now to run backend
```
docker-compose up -d 
```
This should start your backend in port 3000 on ur host.

## Frontend(s) Setup (New)
### 1. Admin Frontend
```bash
git clone https://github.com/rishang19dx/Course-Service---Frontend.git
cd Course-Service---Frontend
git checkout admin_dashboard
npm install
```
To start, 
```bash
npm run dev
```

### 2. Student Frontend
```bash
git clone https://github.com/TripathiIITAdarsh/CMS_FE.git
cd CMS_FE
npm install 
```
To start, 
## Please read note below before starting this
```bash
npm run dev
```
### 3. Faculty Frontend
```bash
git clone https://github.com/MANANMANANMANAN/CMS-Frontend.git
cd CMS-Frontend
npm install 
```
To start, 
```bash
npm start
```


## Note : If something doesnt work
### 1. if the error is in student-frontend, most likely a port issue or a route request issue, please find and correct that bug in api code (Current code might not fully work, there is still work being done in porting student service to unified backend)

### 2. if in any other service, please contact respective guys to correct that bug



### Steps to set-up (old) -- ignore
```bash
git clone https://github.com/Davda-James/CMS-IITMandi.git
git submodule init
git submodule update --init --recursive
```
###### (if u face ssh auth issue try changing links in ```.gitmodules``` to https instead of ssh)

### NOTE
All the submodules are linked NOT by the main branch but instead by some other, so before working in those services, please switch to main branch in that service's directory, where all the updates are done.
